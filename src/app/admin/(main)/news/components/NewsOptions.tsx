'use client'

import { SupabaseContext } from "@/app/SupabaseProvider"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Article } from "@/types/db"
import { Edit, MoreVertical, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useContext, useState } from "react"

export default function NewsOptions({ article }: { article: Article }) {
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const router = useRouter();
    const supabase = useContext(SupabaseContext);

    const handleDelete = async () => {
        if (!supabase) return;
        setDeleting(true);
        const { error } = await supabase.from('news').delete().eq('id', article.id);
        if (error) console.error("Error deleting article:", error);
        setDeleting(false);
        setConfirming(false);
        router.refresh();
    }

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Article actions">
                        <MoreVertical />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => router.push("/admin/news/article/" + article.id)}>
                        <Edit />
                        Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        className="text-destructive"
                        onSelect={() => setTimeout(() => setConfirming(true), 0)}
                    >
                        <Trash2 />
                        Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={confirming} onOpenChange={setConfirming}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete article</DialogTitle>
                        <DialogDescription>
                            &ldquo;{article.title}&rdquo; will be removed from the site. This can&apos;t be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirming(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                            {deleting ? "Deleting…" : "Delete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
