'use client';
import { Workshop } from "@/types/db";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "../../components/PageHeader";
import { Edit, MoreVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Overlay from "@/components/Overlay/Overlay";
import EditWorkshop from "./EditWorkshop";
import { createUserClient } from "@/lib/supabase/client";
import { DataTable, Pill, RowActions } from "../../components/DataTable";

export default function Editor({workshops}: {workshops: Workshop[]}) {
    const [workshopList, setWorkshopList] = useState<Workshop[]>(workshops);
    const [newWorkshop, setNewWorkshop] = useState<boolean>(false);
    const [editWorkshop, setEditWorkshop] = useState<Workshop | undefined>(undefined);
    const [deleteWorkshop, setDeleteWorkshop] = useState<Workshop | undefined>(undefined);
    const supabase = createUserClient();
    const NewWorkshopOverlay = () => {
        return (
            <Overlay close={() => setNewWorkshop(false)} title="Add New Workshop">
                <div>
                    <EditWorkshop submit={async (data: Workshop) => {
                        if (data.cover && data.cover.includes("blob")) {
                            const blob = await fetch(data.cover).then(r => r.blob());
                            const { data: result, error } = await supabase.storage.from('images')
                            .upload(`workshops/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`, blob, {
                                upsert: true,
                                contentType: blob.type
                            });
                            if (error) {
                                console.error("Error uploading image:", error);
                                return;
                            } else {
                                const { data: urlData } = supabase.storage.from('images')
                                .getPublicUrl(`workshops/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`);
                                data.cover = urlData.publicUrl;
                            }
                        }
                        await supabase.from('workshops').insert(data).then(async (res) => {
                            if (res.error) {
                                console.error("Error adding workshop:", res.error);
                            } else {
                                console.log("Workshop added:", data);
                                setWorkshopList([...workshopList, data]);
                                setNewWorkshop(false);
                            }
                        });
                    }} />
                </div>
            </Overlay>
        );
    }
    const EditWorkshopOverlay = () => {
        return (
            <>
            
            <Overlay close={() => setEditWorkshop(undefined)} title="Edit Workshop">
                <div>
                    
                    <EditWorkshop workshop={editWorkshop!} submit={async (data: Workshop) => {
                        if (data.cover && data.cover.includes("blob")) {
                            const blob = await fetch(data.cover).then(r => r.blob());
                            const { data: result, error } = await supabase.storage.from('images')
                            .upload(`workshops/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`, blob, {
                                upsert: true,
                                contentType: blob.type
                            });
                            if (error) {
                                console.error("Error uploading image:", error);
                                return;
                            } else {
                                const { data: urlData } = supabase.storage.from('images')
                                .getPublicUrl(`workshops/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`);
                                data.cover = urlData.publicUrl;
                            }
                        }
                        await supabase.from('workshops').update(data).eq('id', data.id).then(async (res) => {
                            if (res.error) {
                                console.error("Error updating workshop:", res.error);
                            } else {
                                console.log("Workshop updated:", data);
                                setWorkshopList(workshopList.map(w => w.id === data.id ? data : w));
                                setEditWorkshop(undefined);
                            }
                        });
                    }} />
                </div>
            </Overlay>
            </>
        )
    }
    const [deleting, setDeleting] = useState(false);
    const confirmDelete = async () => {
        if (!deleteWorkshop) return;
        setDeleting(true);
        const res = await supabase.from('workshops').delete().eq('id', deleteWorkshop.id);
        if (res.error) {
            console.error("Error deleting workshop:", res.error);
        } else {
            setWorkshopList(workshopList.filter(w => w.id !== deleteWorkshop.id));
            setDeleteWorkshop(undefined);
        }
        setDeleting(false);
    };

    return (
        <>
            <PageHeader title="Workshops" />
            {newWorkshop && <NewWorkshopOverlay />}
            {editWorkshop && <EditWorkshopOverlay />}
            <DataTable
                rows={workshopList.filter(Boolean)}
                columns={[
                    {
                        key: "title",
                        header: "Workshop",
                        sortValue: (w) => w.title.toLowerCase(),
                        cell: (w) => (
                            <div className="min-w-0 max-w-md">
                                <div className="font-medium text-foreground">{w.title}</div>
                                {w.description && <div className="mt-0.5 line-clamp-1 text-[13px] text-muted-foreground">{w.description}</div>}
                            </div>
                        ),
                    },
                    { key: "speaker", header: "Speaker", sortValue: (w) => w.speaker, cell: (w) => w.speaker },
                    {
                        key: "when",
                        header: "When",
                        sortValue: (w) => new Date(w.datetime).getTime(),
                        cell: (w) => {
                            const d = new Date(w.datetime);
                            return (
                                <div className="whitespace-nowrap">
                                    <div className="text-foreground">{d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</div>
                                    <div className="text-[13px] text-muted-foreground">{d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>
                                </div>
                            );
                        },
                    },
                    {
                        key: "status",
                        header: "Status",
                        sortValue: (w) => (new Date(w.datetime) > new Date() ? 0 : 1),
                        cell: (w) => (new Date(w.datetime) > new Date() ? <Pill tone="violet">Upcoming</Pill> : <Pill>Past</Pill>),
                    },
                    { key: "location", header: "Location", sortValue: (w) => w.location ?? "", cell: (w) => <span className="text-muted-foreground">{w.location}</span> },
                    {
                        key: "actions",
                        header: "",
                        className: "w-12",
                        cell: (item) => (
                <RowActions>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Workshop actions">
                                <MoreVertical />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setTimeout(() => setEditWorkshop(item), 0)}>
                                <Edit />
                                Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-destructive"
                                onSelect={() => setTimeout(() => setDeleteWorkshop(item), 0)}
                            >
                                <Trash2 />
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </RowActions>
                        ),
                    },
                ]}
                searchText={(w) => `${w.title} ${w.speaker} ${w.location ?? ""}`}
                searchPlaceholder="Search workshops…"
                empty="No workshops yet"
                action={
                    <Button onClick={() => setNewWorkshop(true)}>
                        <Plus />
                        Add workshop
                    </Button>
                }
            />

            <Dialog open={!!deleteWorkshop} onOpenChange={(open) => !open && setDeleteWorkshop(undefined)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete workshop</DialogTitle>
                        <DialogDescription>
                            &ldquo;{deleteWorkshop?.title}&rdquo; will be removed from the site. This can&apos;t be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteWorkshop(undefined)}>Cancel</Button>
                        <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
                            {deleting ? "Deleting…" : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
