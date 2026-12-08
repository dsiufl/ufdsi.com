'use client';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Article } from "@/types/db";
import Image from "next/image";
import MDEditor from "./MDEditor";
import { useContext, useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SupabaseContext } from "@/app/SupabaseProvider";
import { Spinner } from "@/components/ui/spinner";
import { Calendar as CalendarIcon, Link as LinkIcon, Upload } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { useRouter } from "next/navigation";
import { PageHeader } from "../../../../components/PageHeader";
import { card } from "../../../../components/Section";
export default function Editor({article}: {article: Article}) {
    const [content, setContent] = useState<string>(article.content || "## Article content");
    const [title, setTitle] = useState<string>(article.title || "New article");
    const [pendingTitle, setPendingTitle] = useState<string>(article.title || "New article");
    const [newDate, setNewDate] = useState<Date>(article.created_at ? new Date(article.created_at) : new Date());
    const [titleClicked, setTitleClicked] = useState<boolean>(false);
    const [category, setCategory] = useState<string>(article.category || "Articles");
    const [ descriptionClicked, setDescriptionClicked ] = useState<boolean>(false);
    const [ description, setDescription ] = useState<string>(article.summary);
    const [ pendingDescription, setPendingDescription ] = useState<string>(article.summary);
    const [ changed, setChanged ] = useState<boolean>(false);
    const [ loading, setLoading ] = useState<boolean>(false);
    const [ cover, setCover ] = useState<string>(article.cover || "");
    const [ tempURL, setTempURL ] = useState<string>(cover);
    const [ URLWindow, setURLWindow ] = useState<boolean>(false);

    const router = useRouter();
    const supabaseCtx = useContext(SupabaseContext);
    const ref = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (
            content !== article.content 
            || title !== article.title 
            || (!article.created_at || newDate.toISOString() !== new Date(article.created_at).toISOString())
            || category !== article.category
            || description !== article.summary
        ) {
            setChanged(true);
        } else {
            setChanged(false);
        }
    }, [content, article.content, title, article.title, newDate, article.created_at, category, article.category, description, article.summary]);
    const save = async () => {
        setLoading(true);
        const data = {
            title,
            content,
            category,
            created_at: newDate.toISOString(),
            summary: description,
            cover,
        }
        if (cover && cover.startsWith("blob:")) {
            const blob = await fetch(cover).then((res) => res.blob());
            const { data: uploadData, error: uploadError } = await supabaseCtx?.storage.from("images").upload(`news/cover-${Date.now()}.png`, blob);
            if (uploadError) {
                console.error("Error uploading image:", uploadError);
                setLoading(false);
                return;
            }
            data.cover = supabaseCtx.storage.from("images").getPublicUrl(uploadData.path).data.publicUrl;
            setCover(data.cover);
        }
        const { data: newRow, error }: { data?: Article, error: any } = article.id ? await supabaseCtx?.from('news').update(data).eq('id', article.id) : await supabaseCtx?.from('news').insert(data).select().single();
        if (error) {
            console.error("Error updating article:", error);
        }
        if (newRow && newRow.id && !article.id) {
            router.push("/admin/news/article/" + newRow.id);
            return;
        }
        setLoading(false);
        Object.assign(article, data);
        setChanged(false);
    };

    const revert = () => {
        setCover(article.cover);
        setTitle(article.title);
        setPendingTitle(article.title);
        setContent(article.content);
        setNewDate(new Date(article.created_at));
        setCategory(article.category);
        setDescription(article.summary);
        setPendingDescription(article.summary);
    };

    return (
        <>
        <Dialog open={URLWindow} onOpenChange={setURLWindow}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Cover image URL</DialogTitle>
                </DialogHeader>
                <Input value={tempURL} onChange={(e) => setTempURL(e.currentTarget.value)} placeholder="https://" onKeyDown={(e) => {
                    if (e.key == "Enter") {
                        setCover(tempURL);
                        setURLWindow(false);
                    }
                }} />
                <DialogFooter>
                    <Button variant="outline" onClick={() => setURLWindow(false)}>Cancel</Button>
                    <Button onClick={() => {
                        setCover(tempURL)
                        setURLWindow(false);
                    }}>Use image</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <PageHeader
            title={article.id ? "Edit article" : "New article"}
            actions={
                <>
                    {article.id && changed && <Button variant="outline" onClick={revert}>Revert</Button>}
                    <Button onClick={save} disabled={loading || !changed}>
                        {loading ? <Spinner /> : "Save"}
                    </Button>
                </>
            }
        />

        <div className="grid gap-5 pb-16 xl:grid-cols-[1fr_320px]">
            <div className="min-w-0 space-y-5">
                <section className={card + " space-y-4 p-6"}>
                    <div>
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" value={pendingTitle} onChange={(e) => {
                            setPendingTitle(e.target.value);
                            setTitle(e.target.value);
                        }} className="mt-1.5 h-11 text-base font-medium" />
                    </div>
                    <div>
                        <Label htmlFor="summary">Summary</Label>
                        <Textarea id="summary" value={pendingDescription ?? ""} rows={2} onChange={(e) => {
                            setPendingDescription(e.target.value);
                            setDescription(e.target.value);
                        }} className="mt-1.5" placeholder="One or two lines for the news list" />
                    </div>
                </section>

                <section className={card + " overflow-hidden"}>
                    <MDEditor
                        value={content}
                        onChange={(value) => {
                            value.target && setContent(value.target.value);
                        }}
                    />
                </section>
            </div>

            <aside className="space-y-5">
                <section className={card + " p-5"}>
                    <div className="mb-3 text-sm font-medium">Cover</div>
                    <div className="relative aspect-[3/2] overflow-hidden rounded-xl border bg-muted">
                        <Image
                            src={cover || "/images/logo/hd-transparent-dsi-logo.png"}
                            alt={title || "Cover image"}
                            fill
                            className={cover ? "object-cover" : "object-contain p-8 opacity-40"}
                            unoptimized
                        />
                    </div>
                    <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file || !supabaseCtx) return;
                        setCover(URL.createObjectURL(file));
                    }} />
                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button variant="outline" size="sm" onClick={() => ref.current?.click()}><Upload /> Upload</Button>
                        <Button variant="outline" size="sm" onClick={() => { setTempURL(cover); setURLWindow(true); }}><LinkIcon /> URL</Button>
                    </div>
                </section>

                <section className={card + " space-y-4 p-5"}>
                    <div>
                        <Label>Category</Label>
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger className="mt-1.5">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Articles">Article</SelectItem>
                                <SelectItem value="Competition">Competition</SelectItem>
                                <SelectItem value="Workshop">Workshop article</SelectItem>
                                {!["Articles", "Competition", "Workshop"].includes(category) && <SelectItem value={category}>{category}</SelectItem>}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label>Date</Label>
                        <DropdownMenu modal={true}>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="mt-1.5 w-full justify-start font-normal">
                                    <CalendarIcon />
                                    {newDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                                <Calendar
                                    mode="single"
                                    defaultMonth={newDate}
                                    selected={newDate}
                                    onSelect={(e) => e ? setNewDate(e) : null}
                                />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </section>
            </aside>
        </div>
        </>
    )
}
