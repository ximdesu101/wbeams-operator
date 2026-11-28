import { Wrench } from "lucide-react";

export default function MaintenanceScreen() {
    return (
        <main className="flex min-h-screen w-full items-center justify-center bg-background p-6 text-foreground">
            <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
                    <Wrench className="h-7 w-7" aria-hidden="true" />
                </div>
                <h1 className="text-2xl font-semibold tracking-tight">
                    System under maintenance
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    We&apos;re currently performing scheduled maintenance.
                    Please try again later.
                </p>
            </div>
        </main>
    );
}
