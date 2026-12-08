'use client';
import Loading from "@/components/Loading/Loading";
import Overlay from "@/components/Overlay/Overlay";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createUserClient } from "@/lib/supabase/client";
import { AdminInfo, Profile } from "@/types/db";
import { User } from "@supabase/supabase-js";
import { Edit, Mail, MoreVertical, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "../../components/PageHeader";
import { useEffect, useState } from "react";
import EditUser from "../../components/EditUser";


function UserOverlay({user, token, onClose}: {user: Profile, token: string | undefined, onClose: () => void}) {
    
    return (
        <Overlay close={() => {
            onClose();
        }} title={`Edit User: ${user.first_name} ${user.last_name}`}>
            <div>
                <EditUser admin={true} data={user} onSubmit={async (data: Profile) => {
                    console.log("submitted", data);
                    console.log("token:", token)
                    console.log(user.id)
                    return fetch('/api/users/edit', {
                        method: 'POST',
                        body: JSON.stringify({access_token: token, user: {...data, id: user.id}}),
                        headers: {
                            'Content-Type': 'application/json'
                        }
                    }).then((res) => {
                        if (res.status === 200) {
                            console.log("user edited");
                            onClose();
                        }
                    });
                    
                }} />
            </div>
        </Overlay>
    )
}

function DeleteOverlay({user, token, onClose}: {user: Profile, token: string | undefined, onClose: (user?: Profile) => void}) {
    const [ loading, setLoading ] = useState<boolean>(false);
    const [ error, setError ] = useState<string | undefined>(undefined);
    
    return (
        <Overlay close={() => {
            onClose();
        }} title={`Delete User: ${user.first_name} ${user.last_name}`}>
            {loading?<Loading message="Deleting user..." />:<div>
                { error && <p className="!text-red-500">{error}</p> }
                <p>Are you sure you want to delete this user? This action cannot be undone.</p>
                <div className="flex flex-row gap-4 mt-4">
                    <Button variant="destructive" onClick={() => {
                        setLoading(true);
                        setError(undefined);
                        
                        fetch('/api/users/delete', {
                            method: 'POST',
                            body: JSON.stringify({access_token: token, user_id: user.id}),
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        }).then((res) => {
                            setLoading(false);
                            if (res.status !== 200) {
                                setError("Failed to delete user.");
                                return;
                            }
                            console.log("user deleted");
                            onClose(user);
                            
                        });
                    }}>Delete</Button>
                    
                    <Button variant="secondary" onClick={() => onClose()}>Cancel</Button>
                </div>
            </div>}
        </Overlay>
    )
}

function AddUserOverlay({onClose, token}: {onClose: (user?: Profile) => void, token: string | undefined}) {
    return (
        <Overlay close={() => {
            onClose();
        }} title={`Add User`}>
            <div>
                <EditUser admin={true} data={{} as Profile} onSubmit={async (data: Profile) => {
                    return fetch('/api/users/create', {
                        method: 'POST',
                        body: JSON.stringify({access_token: token, user: data}),
                        headers: {
                            'Content-Type': 'application/json'
                        }
                    }).then((res) => {
                        if (res.status === 200) {
                            console.log("user created");
                            onClose();
                        }
                    });
                }} />
            </div>
        </Overlay>
    )
}

export default function Users({data}: {data: Profile[]}) {
    const [ overlay, setOverlay ] = useState<Profile | undefined>(undefined); 
    const [ deleteOverlay, setDeleteOverlay ] = useState<Profile | undefined>(undefined);
    const [ addUserOverlay, setAddUserOverlay ] = useState<boolean>(false);
    const [ token, setToken ] = useState<string | undefined>(undefined);
    const [ currentUser, setCurrentUser ] = useState<User | undefined>(undefined);
    const [ newData, setNewData ] = useState<Profile[]>(data);
    const supabase = createUserClient();
    useEffect(() => {
        supabase.auth.getSession().then((result) => {
            if (result.data.session) {
                setToken(result.data.session.access_token);
                setCurrentUser(result.data.session.user);
            }
        })
    }, [])
    
    return (
        <>
            <PageHeader
                title="Users"
                actions={
                    <Button onClick={() => setAddUserOverlay(true)}>
                        <Plus />
                        Add user
                    </Button>
                }
            />
            {addUserOverlay && <AddUserOverlay onClose={() => setAddUserOverlay(false)} token={token} />}
            {overlay &&
                <UserOverlay token={token} user={overlay} onClose={(user?) => {
                    setOverlay(undefined);
                    if (user) {
                        const updated = newData.map((u) => u.id === user.id ? user : u);
                        setNewData(updated);
                    }
                }} />
            }
            {deleteOverlay &&
                <DeleteOverlay user={deleteOverlay} token={token} onClose={async (user?: Profile) => {
                    if (user) {
                        setNewData(newData.filter((u) => u.id !== user.id));
                    }
                    setDeleteOverlay(undefined);
                }} />
            }
            <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Role</TableHead>
                            <TableHead className="w-12" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {newData.map((user) => (
                            <TableRow key={user.id}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback className="bg-muted text-xs text-muted-foreground">
                                                {`${user.first_name?.[0] ?? ""}${user.last_name?.[0] ?? ""}`.toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <div className="font-medium">
                                                {user.first_name} {user.last_name}
                                                {user.account_setup === false && (
                                                    <Badge variant="outline" className="ml-2 font-normal text-muted-foreground">
                                                        Invite pending
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">{user.role}</TableCell>
                                <TableCell>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="User actions">
                                                <MoreVertical />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onSelect={() => setTimeout(() => setOverlay(user), 0)}>
                                                <Edit />
                                                Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                                fetch('/api/users/email', {
                                                    method: 'POST',
                                                    body: JSON.stringify({ access_token: token, user }),
                                                })
                                            }}>
                                                <Mail />
                                                Send invite email
                                            </DropdownMenuItem>
                                            {user.id !== currentUser?.id && (
                                                <>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        className="text-destructive"
                                                        onSelect={() => setTimeout(() => setDeleteOverlay(user), 0)}
                                                    >
                                                        <Trash2 />
                                                        Delete
                                                    </DropdownMenuItem>
                                                </>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </>
    )
}
