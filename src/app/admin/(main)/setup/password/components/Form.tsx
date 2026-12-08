'use client';
import { AlertContext } from "@/app/AlertProvider";
import Loading from "@/components/Loading/Loading";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { createUserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";

export default function Form() {
    const form = useForm();
    const supabase = createUserClient();
    const router = useRouter();
    const alertCtx = useContext(AlertContext);
    const [ loading, setLoading ] = useState<boolean>(false);
    const submit = (data) => {
        supabase.auth.updateUser({ password: data.password }).then((result) => {
            if (result.error) {
                console.error("Error updating password:", result.error);
                alertCtx.setAlert("error", "Error updating password: " + result.error.message);

            } else {
                // Redirect to dashboard
                router.push('/admin/dashboard');
            }
        });
    }
    return loading ? <Loading message="Setting password.." /> : (
        <form className="flex w-full flex-col" onSubmit={form.handleSubmit(submit)}>
            <FieldGroup>
                <Field>
                    <Controller
                        name="password"
                        control={form.control}
                        rules={{
                            required: true,
                            minLength: 8
                        }}
                        render={({ field, fieldState}) => (
                            <>
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    {...field}
                                />
                                {fieldState.invalid && (
                                    <FieldError errors={[fieldState.error]} />
                                )}
                                {
                                    fieldState.error && fieldState.error.type === "minLength" ? (
                                        <FieldError errors={[ {message: "Password must be at least 8 characters"} ]} />
                                    ) : <></>
                                }
                            </>
                        )}
                    />
                    <Controller
                        name="confirm"
                        control={form.control}
                        rules={{
                            required: true,
                            validate: (value) => {
                                const password = form.getValues("password");
                                return value === password ? true : "Passwords do not match";
                            }
                        }}
                        render={({ field, fieldState}) => (
                            <>
                                <Label htmlFor="confirm">Confirm password</Label>
                                <Input
                                    id="confirm"
                                    type="password"
                                    {...field}
                                />
                                {fieldState.invalid && (
                                    <>
                                    <FieldError errors={[fieldState.error]} />
                                    </>
                                )}
                            </>
                        )}
                    />
                    <Field>
                        <Button className="mt-2 w-full" type="submit">Create password</Button>
                    </Field>
                </Field>
            </FieldGroup>
        </form>
    );
}