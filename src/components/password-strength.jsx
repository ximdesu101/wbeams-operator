import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export const PASSWORD_REQUIREMENTS = [
    {
        key: "length",
        label: "At least 9 characters",
        test: (password) => password.length >= 9,
    },
    {
        key: "lowercase",
        label: "At least one lowercase letter (a-z)",
        test: (password) => /[a-z]/.test(password),
    },
    {
        key: "uppercase",
        label: "At least one uppercase letter (A-Z)",
        test: (password) => /[A-Z]/.test(password),
    },
    {
        key: "number",
        label: "At least one number (0-9)",
        test: (password) => /[0-9]/.test(password),
    },
    {
        key: "special",
        label: "At least one special character (@, #, $, %, !, &, etc.)",
        test: (password) => /[^A-Za-z0-9]/.test(password),
    },
];

export function getPasswordStrength(password = "") {
    const checks = PASSWORD_REQUIREMENTS.map((requirement) => ({
        ...requirement,
        satisfied: requirement.test(password),
    }));
    const score = checks.filter((requirement) => requirement.satisfied).length;

    if (score <= 2) {
        return { score, label: "Weak", checks, tone: "weak" };
    }

    if (score === 3) {
        return { score, label: "Fair", checks, tone: "fair" };
    }

    if (score === 4) {
        return { score, label: "Good", checks, tone: "good" };
    }

    return { score, label: "Strong", checks, tone: "strong" };
}

export function isPasswordValid(password = "") {
    return PASSWORD_REQUIREMENTS.every((requirement) => requirement.test(password));
}

const toneStyles = {
    weak: {
        bar: "bg-red-500",
        text: "text-red-600 dark:text-red-400",
    },
    fair: {
        bar: "bg-amber-500",
        text: "text-amber-600 dark:text-amber-400",
    },
    good: {
        bar: "bg-blue-500",
        text: "text-blue-600 dark:text-blue-400",
    },
    strong: {
        bar: "bg-emerald-500",
        text: "text-emerald-600 dark:text-emerald-400",
    },
};

export function PasswordStrength({ password = "", className }) {
    const strength = getPasswordStrength(password);
    const percentage = (strength.score / PASSWORD_REQUIREMENTS.length) * 100;
    const tone = toneStyles[strength.tone];

    return (
        <div className={cn("space-y-2", className)}>
            <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Password strength</span>
                    <span className={cn("font-medium", tone.text)}>{strength.label}</span>
                </div>
                <div
                    className="h-2 w-full rounded-full bg-muted"
                    role="progressbar"
                    aria-label="Password strength"
                    aria-valuemin={0}
                    aria-valuemax={PASSWORD_REQUIREMENTS.length}
                    aria-valuenow={strength.score}
                >
                    <div
                        className={cn("h-2 rounded-full transition-all duration-200", tone.bar)}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
            </div>

            <ul className="space-y-1 text-xs">
                {strength.checks.map((requirement) => (
                    <li
                        key={requirement.key}
                        className={cn(
                            "flex items-center gap-2",
                            requirement.satisfied
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                        )}
                    >
                        {requirement.satisfied ? (
                            <CheckCircle2 className="size-3.5 shrink-0" />
                        ) : (
                            <Circle className="size-3.5 shrink-0" />
                        )}
                        <span>{requirement.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
