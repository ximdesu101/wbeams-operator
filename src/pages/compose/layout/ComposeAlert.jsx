import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupTextarea,
} from "@/components/ui/input-group";
import {
    Sheet,
    SheetHeader,
    SheetTitle,
    SheetContent,
    SheetFooter,
    SheetClose,
} from "@/components/ui/sheet";
import {
    Field,
    FieldGroup,
    FieldLabel,
    FieldError,
    FieldContent,
    FieldTitle,
} from "@/components/ui/field";
import { GripVertical, Plus, Send, Trash2 } from "lucide-react";
import { alertSchema } from "@/schemas/alertSchema";
import { zodFieldValidator } from "@/lib/validators";
import { severityStyles } from "@/lib/helper";
import { sendAlert } from "@/services/alertService";

const ComposeAlert = ({ open, onOpenChange, alertType, onSuccess }) => {
    const queryClient = useQueryClient();
    const [instructions, setInstructions] = useState([""]);

    const updateInstruction = (index, value) =>
        setInstructions((prev) =>
            prev.map((item, i) => (i === index ? value : item))
        );
    const addInstruction = () =>
        setInstructions((prev) => [...prev, ""]);
    const removeInstruction = (index) =>
        setInstructions((prev) =>
            prev.length === 1 ? prev : prev.filter((_, i) => i !== index)
        );

    const sendAlertMutation = useMutation({
        mutationFn: (values) =>
            sendAlert({
                alert_type_id: alertType.id,
                title: alertType.name,
                message: values.message,
                response_instructions: instructions
                    .map((line) => line.trim())
                    .filter(Boolean),
                severity: values.severity,
                target_roles: values.targetRoles,
                channels: values.channels,
            }),
        onSuccess: () => {
            toast.success("Alert dispatched successfully.");
            queryClient.invalidateQueries({ queryKey: ["alerts"] });
            queryClient.invalidateQueries({ queryKey: ["recent-dispatched"] });
            form.reset();
            setInstructions([""]);
            onOpenChange(false);
            onSuccess?.();
        },
        onError: (err) => {
            const errors = err.response?.data?.errors;
            if (errors) {
                Object.entries(errors).forEach(([key, messages]) => {
                    form.setFieldMeta(key, (meta) => ({
                        ...meta,
                        errorMap: { onSubmit: messages[0] },
                    }));
                });
            } else {
                toast.error(err.response?.data?.message || "Something went wrong.");
            }
        },
    });

    const form = useForm({
        defaultValues: {
            message: "",
            severity: "low",
            targetRoles: ["student", "faculty", "staff"],
            channels: ["email", "web_push", "sms"],
        },
        onSubmit: async ({ value }) => {
            const result = alertSchema.safeParse(value);
            if (!result.success) {
                result.error.issues.forEach((issue) => {
                    form.setFieldMeta(issue.path[0], (meta) => ({
                        ...meta,
                        errorMap: { onSubmit: issue.message },
                    }));
                });
                return;
            }
            await sendAlertMutation.mutateAsync(result.data);
        },
    });

    useEffect(() => {
        if (!open || !alertType) return;
        form.reset({
            message: alertType.description ?? "",
            severity: alertType.severity ?? "low",
            targetRoles: ["student", "faculty", "staff"],
            channels: ["email", "web_push", "sms"],
        });
        const saved = alertType.response_instructions;
        setInstructions(Array.isArray(saved) && saved.length > 0 ? saved : [""]);
    }, [open, alertType, form]);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="w-full sm:max-w-lg p-0 gap-0 flex flex-col"
                onInteractOutside={(e) => e.preventDefault()}
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        form.handleSubmit();
                    }}
                    noValidate
                    className="flex flex-col h-full min-h-0"
                >
                    {/* Header */}
                    <SheetHeader className="px-6 py-4 border-b shrink-0 space-y-1">
                        <SheetTitle className="text-lg">
                            {alertType?.name ?? "Compose Alert"}
                        </SheetTitle>
                    </SheetHeader>

                    {/* Scrollable body */}
                    <div className="flex-1 overflow-y-auto px-6 py-5">
                        <FieldGroup>
                            {/* Headline */}
                            <form.Field
                                name="message"
                                validators={{
                                    onBlur: zodFieldValidator(alertSchema.shape.message),
                                }}
                            >
                                {(field) => (
                                    <Field data-invalid={!field.state.meta.isValid}>
                                        <FieldLabel htmlFor={field.name}>Headline</FieldLabel>
                                        <InputGroup>
                                            <InputGroupTextarea
                                                id={field.name}
                                                value={field.state.value}
                                                onBlur={field.handleBlur}
                                                onChange={(e) => field.handleChange(e.target.value)}
                                                disabled={sendAlertMutation.isPending}
                                                aria-invalid={!field.state.meta.isValid}
                                            />
                                        </InputGroup>
                                        <FieldError
                                            errors={field.state.meta.errors.map((message) => ({ message }))}
                                        />
                                    </Field>
                                )}
                            </form.Field>

                            {/* Response Instructions */}
                            <Field>
                                <FieldLabel>Response Instructions</FieldLabel>
                                <div className="flex flex-col gap-2">
                                    {instructions.map((step, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center gap-2"
                                        >
                                            <GripVertical className="shrink-0 text-muted-foreground/50" />
                                            <InputGroup className="flex-1">
                                                <InputGroupAddon>
                                                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                                        {index + 1}
                                                    </span>
                                                </InputGroupAddon>
                                                <InputGroupInput
                                                    placeholder={
                                                        index === 0
                                                            ? "e.g. Drop to the ground"
                                                            : index === 1
                                                                ? "e.g. Take cover under sturdy furniture"
                                                                : "Add the next step"
                                                    }
                                                    value={step}
                                                    onChange={(e) =>
                                                        updateInstruction(index, e.target.value)
                                                    }
                                                    disabled={sendAlertMutation.isPending}
                                                />
                                            </InputGroup>
                                            {index === 0 ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    aria-label="Add step"
                                                    onClick={addInstruction}
                                                    disabled={sendAlertMutation.isPending}
                                                    className="shrink-0 text-muted-foreground hover:text-primary"
                                                >
                                                    <Plus className="h-4 w-4" />
                                                </Button>
                                            ) : (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    aria-label="Remove step"
                                                    onClick={() => removeInstruction(index)}
                                                    disabled={sendAlertMutation.isPending}
                                                    className="shrink-0 text-muted-foreground hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </Field>

                            {/* Severity */}
                            <form.Field name="severity">
                                {(field) => (
                                    <Field data-invalid={!field.state.meta.isValid}>
                                        <FieldLabel>Severity</FieldLabel>
                                        <RadioGroup
                                            value={field.state.value}
                                            onValueChange={(val) => field.handleChange(val)}
                                            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                                            disabled={sendAlertMutation.isPending}
                                        >
                                            {[
                                                { value: "low", title: "Low" },
                                                { value: "medium", title: "Medium" },
                                                { value: "high", title: "High" },
                                                { value: "critical", title: "Critical" },
                                            ].map((opt) => {
                                                const styles =
                                                    severityStyles[opt.value];
                                                const selected =
                                                    field.state.value ===
                                                    opt.value;

                                                return (
                                                    <div
                                                        key={opt.value}
                                                        className="relative"
                                                    >
                                                        <RadioGroupItem
                                                            value={opt.value}
                                                            id={`${opt.value}-severity`}
                                                            className="sr-only after:hidden"
                                                        />
                                                        <label
                                                            htmlFor={`${opt.value}-severity`}
                                                            onClick={(event) => {
                                                                event.preventDefault();
                                                                if (
                                                                    !sendAlertMutation.isPending
                                                                ) {
                                                                    field.handleChange(
                                                                        opt.value
                                                                    );
                                                                }
                                                            }}
                                                            className={cn(
                                                                "flex h-10 w-full cursor-pointer touch-manipulation select-none items-center justify-center rounded-md border text-center text-sm transition-colors",
                                                                styles.option,
                                                                selected &&
                                                                    styles.selected,
                                                                sendAlertMutation.isPending &&
                                                                    "cursor-not-allowed opacity-60"
                                                            )}
                                                        >
                                                            {opt.title}
                                                        </label>
                                                    </div>
                                                );
                                            })}
                                        </RadioGroup>
                                        <FieldError
                                            errors={field.state.meta.errors.map((message) => ({ message }))}
                                        />
                                    </Field>
                                )}
                            </form.Field>

                            {/* Target Roles */}
                            <form.Field
                                name="targetRoles"
                                validators={{
                                    onChange: zodFieldValidator(alertSchema.shape.targetRoles),
                                }}
                            >
                                {(field) => {
                                    const toggleRole = (role) => {
                                        const current = field.state.value;
                                        field.handleChange(
                                            current.includes(role)
                                                ? current.filter((r) => r !== role)
                                                : [...current, role]
                                        );
                                    };

                                    const ROLE_DETAILS = [
                                        { value: "student", title: "Students" },
                                        { value: "faculty", title: "Faculty" },
                                        { value: "staff", title: "Staff" },
                                    ];

                                    return (
                                        <Field data-invalid={!field.state.meta.isValid}>
                                            <FieldLabel>Send to</FieldLabel>
                                            <div className="grid grid-cols-3 gap-2">
                                                {ROLE_DETAILS.map((opt) => (
                                                    <FieldLabel
                                                        key={opt.value}
                                                        htmlFor={`${opt.value}-role`}
                                                        className="cursor-pointer"
                                                    >
                                                        <Field
                                                            orientation="horizontal"
                                                            className="items-center justify-between rounded-md border px-3 py-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                                                        >
                                                            <FieldContent>
                                                                <FieldTitle className="text-sm">
                                                                    {opt.title}
                                                                </FieldTitle>
                                                            </FieldContent>
                                                            <Checkbox
                                                                id={`${opt.value}-role`}
                                                                checked={field.state.value.includes(opt.value)}
                                                                onCheckedChange={() => toggleRole(opt.value)}
                                                                disabled={sendAlertMutation.isPending}
                                                            />
                                                        </Field>
                                                    </FieldLabel>
                                                ))}
                                            </div>
                                            <FieldError
                                                errors={field.state.meta.errors.map((message) => ({ message }))}
                                            />
                                        </Field>
                                    );
                                }}
                            </form.Field>

                            {/* Channels */}
                            <form.Field
                                name="channels"
                                validators={{
                                    onChange: zodFieldValidator(alertSchema.shape.channels),
                                }}
                            >
                                {(field) => {
                                    const toggleChannel = (channel) => {
                                        const current = field.state.value;
                                        field.handleChange(
                                            current.includes(channel)
                                                ? current.filter((c) => c !== channel)
                                                : [...current, channel]
                                        );
                                    };

                                    const CHANNEL_DETAILS = [
                                        { value: "email", title: "Email" },
                                        { value: "web_push", title: "In-App" },
                                        { value: "sms", title: "SMS" },
                                    ];

                                    return (
                                        <Field data-invalid={!field.state.meta.isValid}>
                                            <FieldLabel>Channels</FieldLabel>
                                            <div className="grid grid-cols-3 gap-2">
                                                {CHANNEL_DETAILS.map((opt) => (
                                                    <FieldLabel
                                                        key={opt.value}
                                                        htmlFor={`${opt.value}-channel`}
                                                        className="cursor-pointer"
                                                    >
                                                        <Field
                                                            orientation="horizontal"
                                                            className="items-center justify-between rounded-md border px-3 py-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                                                        >
                                                            <FieldContent>
                                                                <FieldTitle className="text-sm">
                                                                    {opt.title}
                                                                </FieldTitle>
                                                            </FieldContent>
                                                            <Checkbox
                                                                id={`${opt.value}-channel`}
                                                                checked={field.state.value.includes(opt.value)}
                                                                onCheckedChange={() => toggleChannel(opt.value)}
                                                                disabled={sendAlertMutation.isPending}
                                                            />
                                                        </Field>
                                                    </FieldLabel>
                                                ))}
                                            </div>
                                            <FieldError
                                                errors={field.state.meta.errors.map((message) => ({ message }))}
                                            />
                                        </Field>
                                    );
                                }}
                            </form.Field>
                        </FieldGroup>
                    </div>

                    {/* Footer */}
                    <SheetFooter className="px-6 py-4 border-t shrink-0 flex-row gap-2 sm:justify-end">
                        <SheetClose asChild>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={sendAlertMutation.isPending}
                                className="flex-1 sm:flex-none"
                            >
                                Cancel
                            </Button>
                        </SheetClose>
                        <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
                            {([canSubmit, isSubmitting]) => (
                                <Button
                                    type="submit"
                                    disabled={
                                        !canSubmit ||
                                        isSubmitting ||
                                        sendAlertMutation.isPending
                                    }
                                    className="flex-1 sm:flex-none"
                                >
                                    {isSubmitting || sendAlertMutation.isPending ? (
                                        <>
                                            <Spinner />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-3.5 h-3.5" />
                                            Send Alert
                                        </>
                                    )}
                                </Button>
                            )}
                        </form.Subscribe>
                    </SheetFooter>
                </form>
            </SheetContent>
        </Sheet>
    );
};

export default ComposeAlert;