import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
    BadgeCheck,
    CalendarDays,
    Camera,
    Mail,
    Phone,
    ShieldCheck,
    Trash2,
    UserRound,
} from "lucide-react";
import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { OperatorMe } from "@/services/authOperatorService";
import { updateOperatorProfile } from "@/services/profileService";
import { operatorProfileSchema } from "@/schemas/profileSchema";
import { zodFieldValidator } from "@/lib/validators";

const MAX_PHOTO_SIZE = 2 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const EMPTY_PROFILE_FORM_VALUES = {
    first_name: "",
    last_name: "",
    email: "",
    contact_number: "",
};

function getInitials(name, email) {
    if (name && typeof name === "string") {
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return "OP";
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function getCachedOperator() {
    try {
        return JSON.parse(localStorage.getItem("operator") || "{}");
    } catch {
        return {};
    }
}

export default function Profile() {
    const queryClient = useQueryClient();
    const fileInputRef = useRef(null);
    const previewUrlRef = useRef(null);
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [photoError, setPhotoError] = useState("");

    function clearPhotoPreview() {
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
            previewUrlRef.current = null;
        }
        setPhotoPreview(null);
    }

    const profileQuery = useQuery({
        queryKey: ["operator-profile"],
        queryFn: OperatorMe,
        refetchOnWindowFocus: false,
    });

    const profile = profileQuery.data?.operator;
    const hasProfile = Boolean(profile);
    const firstName = profile?.first_name;
    const lastName = profile?.last_name;
    const email = profile?.email;
    const contactNumber = profile?.contact_number;

    const profileFormValues = useMemo(() => {
        if (!hasProfile) return null;

        return {
            first_name: firstName ?? "",
            last_name: lastName ?? "",
            email: email ?? "",
            contact_number: contactNumber ?? "",
        };
    }, [hasProfile, firstName, lastName, email, contactNumber]);

    const mutation = useMutation({
        mutationFn: (payload) => updateOperatorProfile(payload),
        onSuccess: (data) => {
            const nextOperator = { ...getCachedOperator(), ...data.operator };
            localStorage.setItem("operator", JSON.stringify(nextOperator));
            window.dispatchEvent(
                new CustomEvent("operator-profile-updated", { detail: nextOperator }),
            );

            clearPhotoPreview();
            setPhotoFile(null);
            setRemovePhoto(false);
            setPhotoError("");
            queryClient.invalidateQueries({ queryKey: ["operator-profile"] });
            toast.success(data.message || "Profile updated successfully.");
        },
        onError: (error) => {
            if (error.response?.status === 422) {
                const errors = error.response.data?.errors;

                if (errors) {
                    Object.entries(errors).forEach(([key, messages]) => {
                        if (key === "photo") {
                            setPhotoError(messages[0]);
                            return;
                        }

                        form.setFieldMeta(key, (meta) => ({
                            ...meta,
                            errorMap: { onSubmit: messages[0] },
                        }));
                    });
                }

                toast.error(
                    error.response.data?.message || "Please check the highlighted fields.",
                );
                return;
            }

            toast.error(error.response?.data?.message || "Unable to update your profile.");
        },
    });

    const form = useForm({
        defaultValues: profileFormValues ?? EMPTY_PROFILE_FORM_VALUES,
        onSubmit: async ({ value }) => {
            const result = operatorProfileSchema.safeParse(value);

            if (!result.success) {
                result.error.issues.forEach((issue) => {
                    form.setFieldMeta(issue.path[0], (meta) => ({
                        ...meta,
                        errorMap: { onSubmit: issue.message },
                    }));
                });
                return;
            }

            const payload = new FormData();
            Object.entries(result.data).forEach(([key, fieldValue]) => {
                payload.append(key, fieldValue);
            });

            if (photoFile) {
                payload.append("photo", photoFile);
            } else if (removePhoto) {
                payload.append("remove_photo", "1");
            }

            await mutation.mutateAsync(payload);
        },
    });

    useEffect(() => {
        if (!profileFormValues) return;

        form.reset(profileFormValues);
    }, [profileFormValues, form]);

    useEffect(() => () => {
        if (previewUrlRef.current) {
            URL.revokeObjectURL(previewUrlRef.current);
        }
    }, []);

    const handlePhotoSelect = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) return;

        if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
            setPhotoError("Choose a JPG, PNG, or WebP image.");
            return;
        }

        if (file.size > MAX_PHOTO_SIZE) {
            setPhotoError("Photo must be 2 MB or smaller.");
            return;
        }

        clearPhotoPreview();

        const url = URL.createObjectURL(file);
        previewUrlRef.current = url;
        setPhotoPreview(url);
        setPhotoError("");
        setRemovePhoto(false);
        setPhotoFile(file);
    };

    const handleRemovePhoto = () => {
        clearPhotoPreview();
        setPhotoError("");
        setPhotoFile(null);
        setRemovePhoto(true);
    };

    const displayName = profile?.full_name || getCachedOperator().name || "Operator";
    const photoSrc = photoPreview || (!removePhoto ? profile?.photo_url : null);
    const emailVerified = profile?.email_verified === true || Boolean(profile?.email_verified_at);

    if (profileQuery.isLoading) {
        return (
            <div className="flex min-h-64 items-center justify-center">
                <Spinner className="size-6" />
            </div>
        );
    }

    if (profileQuery.isError || !profile) {
        return (
            <Card className="mx-auto w-full max-w-lg">
                <CardHeader>
                    <CardTitle>Unable to load profile</CardTitle>
                    <CardDescription>
                        Please refresh the page or sign in again.
                    </CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <div className="mx-auto w-full max-w-5xl space-y-4">
            <div className="flex flex-col gap-1">
                <h1 className="text-xl font-semibold tracking-tight">Profile</h1>
                <p className="text-sm text-muted-foreground">
                    Manage your personal details and profile photo.
                </p>
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
                <Card className="self-start">
                    <CardContent className="flex flex-col items-center gap-5 pt-6 text-center">
                        <div className="relative">
                            <Avatar className="size-24 text-2xl">
                                <AvatarImage src={photoSrc || undefined} alt={displayName} />
                                <AvatarFallback>
                                    {getInitials(displayName, profile.email)}
                                </AvatarFallback>
                            </Avatar>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                aria-label="Change profile photo"
                                className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border border-background bg-foreground text-background shadow-sm transition-colors hover:bg-foreground/85"
                            >
                                <Camera className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-1">
                            <p className="font-medium">{displayName}</p>
                            <p className="text-sm text-muted-foreground">{profile.email}</p>
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                                <Badge variant="secondary">{profile.status_label || profile.status}</Badge>
                                <Badge variant="outline">Operator</Badge>
                                {emailVerified ? (
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                                    >
                                        <BadgeCheck className="size-3" />
                                        Email verified
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-amber-500/30 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                                    >
                                        <Mail className="size-3" />
                                        Email unverified
                                    </Badge>
                                )}
                            </div>
                        </div>

                        <input
                            ref={fileInputRef}
                            id="operator-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={handlePhotoSelect}
                        />

                        <div className="w-full space-y-2 text-left">
                            <div className="flex items-center justify-between gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <Camera className="size-4" />
                                    Change photo
                                </Button>
                                {(profile.photo || photoFile || removePhoto) && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label="Remove photo"
                                        onClick={handleRemovePhoto}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                JPG, PNG, or WebP. Maximum 2 MB.
                            </p>
                            {photoError ? (
                                <p className="text-xs text-destructive">{photoError}</p>
                            ) : null}
                        </div>

                        <Separator className="w-full" />

                        <div className="w-full space-y-3 text-left text-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <UserRound className="size-4" />
                                <span className="font-mono text-xs text-foreground">
                                    {profile.operator_id}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <CalendarDays className="size-4" />
                                <span>Joined {formatDate(profile.activated_at)}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        form.handleSubmit();
                    }}
                    noValidate
                >
                    <Card>
                        <CardHeader className="border-b">
                            <CardTitle>Personal information</CardTitle>
                            <CardDescription>
                                Update the details used to identify you across the system.
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="pt-5">
                            <FieldGroup>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <form.Field
                                        name="first_name"
                                        validators={{
                                            onBlur: zodFieldValidator(
                                                operatorProfileSchema.shape.first_name,
                                            ),
                                        }}
                                    >
                                        {(field) => (
                                            <Field data-invalid={!field.state.meta.isValid}>
                                                <FieldLabel htmlFor={field.name}>First name</FieldLabel>
                                                <Input
                                                    id={field.name}
                                                    value={field.state.value}
                                                    onBlur={field.handleBlur}
                                                    onChange={(event) =>
                                                        field.handleChange(event.target.value)
                                                    }
                                                    disabled={mutation.isPending}
                                                    aria-invalid={!field.state.meta.isValid}
                                                    autoComplete="given-name"
                                                />
                                                <FieldError
                                                    errors={field.state.meta.errors.map((message) => ({
                                                        message,
                                                    }))}
                                                />
                                            </Field>
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="last_name"
                                        validators={{
                                            onBlur: zodFieldValidator(
                                                operatorProfileSchema.shape.last_name,
                                            ),
                                        }}
                                    >
                                        {(field) => (
                                            <Field data-invalid={!field.state.meta.isValid}>
                                                <FieldLabel htmlFor={field.name}>Last name</FieldLabel>
                                                <Input
                                                    id={field.name}
                                                    value={field.state.value}
                                                    onBlur={field.handleBlur}
                                                    onChange={(event) =>
                                                        field.handleChange(event.target.value)
                                                    }
                                                    disabled={mutation.isPending}
                                                    aria-invalid={!field.state.meta.isValid}
                                                    autoComplete="family-name"
                                                />
                                                <FieldError
                                                    errors={field.state.meta.errors.map((message) => ({
                                                        message,
                                                    }))}
                                                />
                                            </Field>
                                        )}
                                    </form.Field>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <form.Field
                                        name="email"
                                        validators={{
                                            onBlur: zodFieldValidator(
                                                operatorProfileSchema.shape.email,
                                            ),
                                        }}
                                    >
                                        {(field) => (
                                            <Field data-invalid={!field.state.meta.isValid}>
                                                <FieldLabel htmlFor={field.name}>Email address</FieldLabel>
                                                <Input
                                                    id={field.name}
                                                    type="email"
                                                    value={field.state.value}
                                                    onBlur={field.handleBlur}
                                                    onChange={(event) =>
                                                        field.handleChange(event.target.value)
                                                    }
                                                    disabled={mutation.isPending}
                                                    aria-invalid={!field.state.meta.isValid}
                                                    autoComplete="email"
                                                />
                                                <FieldError
                                                    errors={field.state.meta.errors.map((message) => ({
                                                        message,
                                                    }))}
                                                />
                                            </Field>
                                        )}
                                    </form.Field>

                                    <form.Field
                                        name="contact_number"
                                        validators={{
                                            onBlur: zodFieldValidator(
                                                operatorProfileSchema.shape.contact_number,
                                            ),
                                        }}
                                    >
                                        {(field) => (
                                            <Field data-invalid={!field.state.meta.isValid}>
                                                <FieldLabel htmlFor={field.name}>Contact number</FieldLabel>
                                                <Input
                                                    id={field.name}
                                                    inputMode="numeric"
                                                    maxLength={11}
                                                    value={field.state.value}
                                                    onBlur={field.handleBlur}
                                                    onChange={(event) =>
                                                        field.handleChange(
                                                            event.target.value
                                                                .replace(/\D/g, "")
                                                                .slice(0, 11),
                                                        )
                                                    }
                                                    disabled={mutation.isPending}
                                                    aria-invalid={!field.state.meta.isValid}
                                                    autoComplete="tel"
                                                />
                                                <FieldError
                                                    errors={field.state.meta.errors.map((message) => ({
                                                        message,
                                                    }))}
                                                />
                                            </Field>
                                        )}
                                    </form.Field>
                                </div>
                            </FieldGroup>
                        </CardContent>

                        <CardContent className="border-t pt-5">
                            <FieldGroup>
                                <div>
                                    <p className="text-sm font-medium">Account details</p>
                                    <FieldDescription>
                                        These details are managed by the system administrator.
                                    </FieldDescription>
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
                                        <ShieldCheck className="mt-0.5 size-4 text-muted-foreground" />
                                        <div className="min-w-0">
                                            <p className="text-xs text-muted-foreground">Status</p>
                                            <p className="truncate text-sm font-medium">
                                                {profile.status_label || profile.status}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
                                        <Mail className="mt-0.5 size-4 text-muted-foreground" />
                                        <div className="min-w-0">
                                            <p className="text-xs text-muted-foreground">Operator ID</p>
                                            <p className="truncate font-mono text-xs font-medium">
                                                {profile.operator_id}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3 sm:col-span-2">
                                        <Phone className="mt-0.5 size-4 text-muted-foreground" />
                                        <div className="min-w-0">
                                            <p className="text-xs text-muted-foreground">Contact on record</p>
                                            <p className="text-sm font-medium">{profile.contact_number}</p>
                                        </div>
                                    </div>
                                </div>
                            </FieldGroup>
                        </CardContent>

                        <CardFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-muted-foreground">
                                Changes are saved to your operator account.
                            </p>
                            <Button type="submit" disabled={mutation.isPending}>
                                {mutation.isPending ? (
                                    <>
                                        <Spinner />
                                        Saving…
                                    </>
                                ) : (
                                    "Save changes"
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </div>
        </div>
    );
}
