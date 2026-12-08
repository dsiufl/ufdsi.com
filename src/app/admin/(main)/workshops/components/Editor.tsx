'use client';
import { Workshop } from "@/types/db";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "../../components/PageHeader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Edit, MoreVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Overlay from "@/components/Overlay/Overlay";
import EditWorkshop from "./EditWorkshop";
import { createUserClient } from "@/lib/supabase/client";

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
            <PageHeader
                title="Workshops"
                actions={
                    <Button onClick={() => setNewWorkshop(true)}>
                        <Plus />
                        Add workshop
                    </Button>
                }
            />
            {newWorkshop && <NewWorkshopOverlay />}
            {editWorkshop && <EditWorkshopOverlay />}
            <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Speaker</TableHead>
                            <TableHead>When</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead className="w-12" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {workshopList.filter(Boolean).length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                                    No workshops yet
                                </TableCell>
                            </TableRow>
                        )}
                        {workshopList.filter(Boolean).map(item => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.title}</TableCell>
                                <TableCell className="text-muted-foreground">{item.speaker}</TableCell>
                                <TableCell className="whitespace-nowrap text-muted-foreground">
                                    {new Date(item.datetime).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                                </TableCell>
                                <TableCell className="text-muted-foreground">{item.location}</TableCell>
                                <TableCell>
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
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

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
