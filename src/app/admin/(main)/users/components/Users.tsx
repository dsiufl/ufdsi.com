'use client';
import Loading from "@/components/Loading/Loading";
import Overlay from "@/components/Overlay/Overlay";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { createUserClient } from "@/lib/supabase/client";
import { AdminInfo, Profile } from "@/types/db";
import { User } from "@supabase/supabase-js";
import { Edit, Mail, MoreVertical, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "../../components/PageHeader";
import { useEffect, useState } from "react";
import EditUser from "../../components/EditUser";
import { DataTable, Pill, RowActions } from "../../components/DataTable";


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
            <PageHeader title="Users" />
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
            <DataTable
                rows={newData}
                columns={[
                    {
                        key: "name",
                        header: "Name",
                        sortValue: (u) => `${u.first_name} ${u.last_name}`.toLowerCase(),
                        cell: (u) => (
                            <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9 border-0">
                                    <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                                        {`${u.first_name?.[0] ?? ""}${u.last_name?.[0] ?? ""}`.toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                    <div className="font-medium text-foreground">{u.first_name} {u.last_name}</div>
                                    <div className="truncate text-[13px] text-muted-foreground">{u.email}</div>
                                </div>
                            </div>
                        ),
                    },
                    { key: "role", header: "Role", sortValue: (u) => u.role ?? "", cell: (u) => u.role },
                    {
                        key: "status",
                        header: "Status",
                        sortValue: (u) => (u.account_setup === false ? 1 : 0),
                        cell: (u) => (u.account_setup === false ? <Pill tone="amber">Invite pending</Pill> : <Pill tone="green">Active</Pill>),
                    },
                    {
                        key: "actions",
                        header: "",
                        className: "w-12",
                        cell: (user) => (
                            <RowActions>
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
                            </RowActions>
                        ),
                    },
                ]}
                searchText={(u) => `${u.first_name} ${u.last_name} ${u.email} ${u.role}`}
                searchPlaceholder="Search people…"
                empty="No users yet"
                action={
                    <Button onClick={() => setAddUserOverlay(true)}>
                        <Plus />
                        Add user
                    </Button>
                }
            />
        </>
    )
}
