"use client";

import { Input } from "@/components/ui/input";
import { useState } from "react";

export default function InlineEdit({ onSave, initialValue, initialActive }: { onSave: (value: string) => void; initialValue: string; initialActive?: boolean }) {
    const [value, setValue] = useState(initialValue);
    const [active, setActive] = useState(initialActive || false);

    const save = () => {
        onSave(value);
        setActive(false);
    };

    if (active) {
        return (
            <Input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") save();
                    else if (e.key === "Escape") {
                        setActive(false);
                        setValue(initialValue);
                    }
                }}
                onBlur={save}
                className="h-9"
                autoFocus
            />
        );
    }
    return (
        <button
            type="button"
            onClick={() => setActive(true)}
            className="-mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left hover:bg-muted"
        >
            {value || <span className="text-muted-foreground">Click to edit</span>}
        </button>
    );
}
