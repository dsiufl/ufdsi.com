'use client';
import Overlay from "@/components/Overlay/Overlay";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { createUserClient } from "@/lib/supabase/client";
import { AdminInfo, Profile } from "@/types/db";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";
import { PageHeader } from "../components/PageHeader";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

export default function Settings({data, className}: {data?: AdminInfo, className?: string}) {
    const form = useForm();
    const passwdForm = useForm();
    const supabase = createUserClient()
    const [ passwordOverlay, setPasswordOverlay ] = useState<boolean>(false);
    const [ loading, setLoading ] = useState<boolean>(false);
    const [ error, setError ] = useState<string | null>(null);
    const [ saved, setSaved ] = useState<boolean>(false);

    const submitHandler = async (values: Profile) => {
        setLoading(true);
        setSaved(false);
        setError(null);
        if (values.pictureURL?.startsWith('blob:')) {
            const blob = await fetch(values.pictureURL).then(r => r.blob());
            const { data: uploadData, error: uploadError } = await supabase.storage.from('images').upload(`team/${data?.id}.jpg`, blob, {
                upsert: true
            });
            if (uploadError) {
                console.error("Error uploading image:", uploadError);
                setError("Error uploading image");
                setLoading(false);
                return;
            }
            values.pictureURL = supabase.storage.from('images').getPublicUrl(uploadData.path).data.publicUrl;
        }
        // Only submit editable profile fields — role/email/publish are not user-editable
        // and are blocked by the column-level UPDATE grant on admin.people.
        const { data: result, error } = await supabase.schema('admin').from('people').update({
            first_name: values.first_name,
            last_name: values.last_name,
            pictureURL: values.pictureURL,
        }).eq('id', data?.id);
        if (error) {
            console.error("Error updating profile:", error);
            setError("Error updating profile");
        } else {
            setSaved(true);
        }
        setLoading(false);  
    }
    const passwordSubmitHandler = async (values: any) => {
        console.log(values);
        setLoading(true);
        const { data: check , error: checkError } = await supabase.auth.signInWithPassword({
            email: data?.email!,
            password: values.current_password
        });
        if (checkError || !check.user) {
            console.error("Current password is incorrect:", checkError);
            setError("Current password is incorrect");
            setLoading(false);
            return;
        }
        const { data: result, error } = await supabase.auth.updateUser({
            password: values.new_password
        });
        if (error) {
            console.error("Error updating password:", error);
            setError("Error updating password");
        } else {
            setPasswordOverlay(false);
            passwdForm.reset();
        }
        setLoading(false);

    }
    return (
        <div className={className}>
            <PageHeader title="Settings" />
            { passwordOverlay && (
                <Overlay close={() => {
                    setPasswordOverlay(false);
                    passwdForm.reset();
                    setError(null);
                }} title="Change Password">
                    <form className="flex flex-col w-full p-4 gap-4" onSubmit={passwdForm.handleSubmit(passwordSubmitHandler)}>
                    <FieldGroup>
                        {error && <FieldError>{error}</FieldError>}
                        <Controller
                                name="current_password"
                                control={passwdForm.control}
                                defaultValue={''}
                                rules={{required: true}}
                                render={({ field, fieldState }) => (
                                    <Field aria-label="Password" aria-invalid={!!fieldState.error}>
                                        <FieldLabel>Current Password</FieldLabel>
                                        <Input {...field} type="password" placeholder="Current Password" />
                                        {fieldState.error && field.value.length > 0 && <FieldError>{fieldState.error?.message || "Current password is required"}</FieldError>}
                                    </Field>
                                )}
                        />
                        <Controller
                                name="new_password"
                                control={passwdForm.control}
                                defaultValue={ ''}
                                rules={{required: true}}
                                render={({ field, fieldState }) => (
                                    <Field aria-label="Password" aria-invalid={!!fieldState.error}>
                                        <FieldLabel>New Password</FieldLabel>
                                        <Input {...field} type="password" placeholder="Password" />
                                        {fieldState.error && field.value.length > 0 && <FieldError>{fieldState.error?.message || "New password is required"}</FieldError>}
                                    </Field>
                                )}
                        />
                        <Controller
                                name="confirm_password"
                                control={passwdForm.control}
                                defaultValue={ ''}
                                rules={{validate: (i) => {
                                    return passwdForm.control._formValues.new_password === i || "Passwords do not match";
                                }, required: true}}
                                render={({ field, fieldState }) => (
                                    <Field aria-label="Password" aria-invalid={!!fieldState.error}>
                                        <FieldLabel>Confirm New Password</FieldLabel>
                                        <Input {...field} type="password" placeholder="Password" />
                                        <FieldError>{fieldState.error?.message}</FieldError>
                                    </Field>
                                )}
                        />
                        
                        <div className="flex w-full justify-center">
                            <Button className="w-fit" type="submit">{ loading ? <Spinner /> : "Change password" }</Button>
                        </div>
                        
                    </FieldGroup>
                </form>
                </Overlay>
            ) }
            <Card>
                <form onSubmit={form.handleSubmit(submitHandler)}>
                    <CardHeader>
                        <CardTitle className="text-base">Profile</CardTitle>
                        <CardDescription className="m-0">Your name and headshot show up on the team page.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-8 md:grid-cols-[160px_1fr]">
                        <Controller
                            name="pictureURL"
                            control={form.control}
                            defaultValue={data?.pictureURL || ''}
                            render={({ field }) => (
                                <div className="flex flex-col items-start gap-3">
                                    <Image
                                        src={field.value || '/images/logo/logo.svg'}
                                        alt={`${data?.first_name} ${data?.last_name}`}
                                        width={160}
                                        height={160}
                                        unoptimized={field.value?.startsWith('blob:')}
                                        className="aspect-square rounded-xl border object-cover"
                                    />
                                    <Button type="button" variant="outline" size="sm" asChild>
                                        <label className="cursor-pointer">
                                            Change photo
                                            <input
                                                type="file"
                                                accept="image/*"
                                                className="sr-only"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) field.onChange(URL.createObjectURL(file));
                                                }}
                                            />
                                        </label>
                                    </Button>
                                </div>
                            )}
                        />
                        <FieldGroup>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Controller
                                    name="first_name"
                                    control={form.control}
                                    defaultValue={data?.first_name || ''}
                                    render={({ field, fieldState }) => (
                                        <Field aria-invalid={!!fieldState.error}>
                                            <FieldLabel>First name</FieldLabel>
                                            <Input {...field} />
                                        </Field>
                                    )}
                                />
                                <Controller
                                    name="last_name"
                                    control={form.control}
                                    defaultValue={data?.last_name || ''}
                                    render={({ field, fieldState }) => (
                                        <Field aria-invalid={!!fieldState.error}>
                                            <FieldLabel>Last name</FieldLabel>
                                            <Input {...field} />
                                        </Field>
                                    )}
                                />
                            </div>
                            <Field>
                                <FieldLabel>Email</FieldLabel>
                                <Input value={data?.email || ''} disabled readOnly />
                            </Field>
                            <Field>
                                <FieldLabel>Role</FieldLabel>
                                <Input value={data?.role || ''} disabled readOnly />
                                <div className="text-xs text-muted-foreground">
                                    A Technology Coordinator can change your email or role.
                                </div>
                            </Field>
                        </FieldGroup>
                    </CardContent>
                    <CardFooter className="justify-end gap-3 border-t pt-6">
                        {error && !passwordOverlay && <span className="text-sm text-destructive">{error}</span>}
                        {saved && <span className="text-sm text-muted-foreground">Saved</span>}
                        <Button type="submit" disabled={loading}>{loading ? <Spinner /> : "Save"}</Button>
                    </CardFooter>
                </form>
            </Card>

            <Card className="mt-6">
                <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-base">Password</CardTitle>
                    <Button variant="outline" onClick={() => setPasswordOverlay(true)}>Change password</Button>
                </CardHeader>
            </Card>
        </div>
    )
}
