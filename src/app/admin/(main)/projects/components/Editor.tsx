'use client';
import { useContext, useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "../../components/PageHeader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Edit, MoreVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Overlay from "@/components/Overlay/Overlay";
import { createUserClient } from "@/lib/supabase/client";
import { Project } from "@/types/db";
import EditProject from "./EditProject";
import { AlertContext } from "@/app/AlertProvider";

export default function Editor({projects}: {projects: Project[]}) {
    const [projectList, setprojectList] = useState<Project[]>(projects);
    const [newProject, setNewProject] = useState<boolean>(false);
    const [editProject, setEditProject] = useState<Project | undefined>(undefined);
    const [deleteProject, setDeleteProject] = useState<Project | undefined>(undefined);
    const supabase = createUserClient();
    const alertCtx = useContext(AlertContext)
    const NewProjectOverlay = () => {
        return (
            <Overlay close={() => setNewProject(false)} title="Add New Project">
                <div>
                    <EditProject submit={async (data: Project) => {
                        if (data.cover && data.cover.includes("blob")) {
                            const blob = await fetch(data.cover).then(r => r.blob());
                            const { data: result, error } = await supabase.storage.from('images')
                            .upload(`projects/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`, blob, {
                                upsert: true,
                                contentType: blob.type
                            });
                            if (error) {
                                console.error("Error uploading image:", error);
                                alertCtx.setAlert("error", "Error uploading image" + error.message)
                                return;
                            } else {
                                const { data: urlData } = supabase.storage.from('images')
                                .getPublicUrl(`projects/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`);
                                data.cover = urlData.publicUrl;
                            }
                        }
                        await supabase.from('projects').insert(data).then(async (res) => {
                            if (res.error) {
                                console.error("Error adding project:", res.error);
                                alertCtx.setAlert("error","Error adding project: " + res.error)
                            } else {
                                console.log("Project added:", data);
                                setprojectList([...projectList, data]);
                                setNewProject(false);
                            }
                        });
                    }} />
                </div>
            </Overlay>
        );
    }
    const EditProjectOverlay = () => {
        return (
            <>
            
            <Overlay close={() => setEditProject(undefined)} title="Edit Project">
                <div>
                    
                    <EditProject project={editProject!} submit={async (data: Project) => {
                        if (data.cover && data.cover.includes("blob")) {
                            const blob = await fetch(data.cover).then(r => r.blob());
                            const { data: result, error } = await supabase.storage.from('images')
                            .upload(`projects/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`, blob, {
                                upsert: true,
                                contentType: blob.type
                            });
                            if (error) {
                                console.error("Error uploading image:", error);
                                alertCtx.setAlert("error", "Error uploading image" + error.message)
                                return;
                            } else {
                                const { data: urlData } = supabase.storage.from('images')
                                .getPublicUrl(`projects/${data.title.replace(/\s+/g, '_').toLowerCase()}.jpg`);
                                data.cover = urlData.publicUrl;
                            }
                        }
                        await supabase.from('projects').update(data).eq('id', data.id).then(async (res) => {
                            if (res.error) {
                                console.error("Error updating project:", res.error);
                                alertCtx.setAlert("error", "Error updating project" + res.error)
                            } else {
                                console.log("Project updated:", data);
                                setprojectList(projectList.map(w => w.id === data.id ? data : w));
                                setEditProject(undefined);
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
        if (!deleteProject) return;
        setDeleting(true);
        const res = await supabase.from('projects').delete().eq('id', deleteProject.id);
        if (res.error) {
            alertCtx.setAlert("error", "Error deleting project: " + res.error.message);
        } else {
            setprojectList(projectList.filter(w => w.id !== deleteProject.id));
            setDeleteProject(undefined);
        }
        setDeleting(false);
    };

    return (
        <>
            <PageHeader
                title="Projects"
                actions={
                    <Button onClick={() => setNewProject(true)}>
                        <Plus />
                        Add project
                    </Button>
                }
            />
            {newProject && <NewProjectOverlay />}
            {editProject && <EditProjectOverlay />}
            <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Lead</TableHead>
                            <TableHead className="w-12" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {projectList.filter(Boolean).length === 0 && (
                            <TableRow>
                                <TableCell colSpan={3} className="py-12 text-center text-muted-foreground">
                                    No projects yet
                                </TableCell>
                            </TableRow>
                        )}
                        {projectList.filter(Boolean).map(item => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.title}</TableCell>
                                <TableCell className="text-muted-foreground">{item.lead}</TableCell>
                                <TableCell>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Project actions">
                                                <MoreVertical />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onSelect={() => setTimeout(() => setEditProject(item), 0)}>
                                                <Edit />
                                                Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                className="text-destructive"
                                                onSelect={() => setTimeout(() => setDeleteProject(item), 0)}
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

            <Dialog open={!!deleteProject} onOpenChange={(open) => !open && setDeleteProject(undefined)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete project</DialogTitle>
                        <DialogDescription>
                            &ldquo;{deleteProject?.title}&rdquo; will be removed from the site. This can&apos;t be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteProject(undefined)}>Cancel</Button>
                        <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
                            {deleting ? "Deleting…" : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
