import React, { useContext, useState } from "react";
import { 
  handleKeyDown, 
  shortcuts, 
  TextAreaCommandOrchestrator,
  getCommands,
} from '@uiw/react-md-editor';
import { useRef  } from "react";
import { Textarea } from "@/components/ui/textarea";
import { BoldIcon, Heading1, Heading1Icon, Heading2Icon, Heading3Icon, ImageUpIcon, ListIcon, ListOrderedIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import MarkdownWrapper from "@/components/MarkdownWrapper";
import { SupabaseContext } from "@/app/SupabaseProvider";
import TurndownService from "turndown";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { AlertContext } from "@/app/AlertProvider";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";


export default function MDEditor({ value, onChange }) {
  const textareaRef = React.useRef(null);
  const orchestratorRef = React.useRef<TextAreaCommandOrchestrator | null>(null);
  const supabaseCtx = useContext(SupabaseContext)
  const turndownRef = useRef(new TurndownService());
  const alertCtx = useContext(AlertContext);
  const ref = useRef<HTMLInputElement>(null);
  const [ URLWindow, setURLWindow ] = useState<boolean>(false);
  const [ imageURL, setImageURL ] = useState("");
  
  React.useEffect(() => {
    if (textareaRef.current) {
      orchestratorRef.current = new TextAreaCommandOrchestrator(textareaRef.current);
    }
  }, []);

  const onKeyDown = (e) => {
    handleKeyDown(e, 2, false);
    if (orchestratorRef.current) {
      shortcuts(e, getCommands(), orchestratorRef.current);
    }
  };

  const iconFuncs = [
    {
        icon: (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <div>
                    <ImageUpIcon />
                    <Input type="file" accept="image/*" className="hidden" ref={ref} onChange={(e) => {
                        const file = e.target.files[0];
                        if (!file) return;
                        alertCtx.setAlert("info", "Uploading image...");
                        supabaseCtx.upload(`images/${crypto.randomUUID()}`, file).then((res) => {
                            if (typeof res !== 'string' && res.error && !res.error.includes("already exists")) {
                                console.error("Error uploading image:", res.error);
                                alertCtx.setAlert("error", "Error uploading image: " + res.error);
                                return;
                            }   
                            const markdownImage = `![${file.name}](${res})`;
                            onChange({target: {value: `${value}\n${markdownImage}`}});
                            alertCtx.clearAlert();
                        });
                    }}/>
                    </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => ref.current?.click()}>Upload image</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                        setURLWindow(true)
                    }}>Set image URL</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        ),
        name: "Upload Image",
        func: () => {
            
        }
    },
    {
        icon: <BoldIcon />,
        name: "Bold",
        func: () => {
            if (orchestratorRef.current) {
                orchestratorRef.current.executeCommand(getCommands()[0]);
            }
        }
    },
    {
        icon: <Heading1Icon />,
        name: "Heading 1",
        func: () => {
            if (orchestratorRef.current) {                
                orchestratorRef.current.executeCommand(getCommands()[4].children[1]);
            }
        }
    },
    {
        icon: <Heading2Icon />,
        name: "Heading 2",
        func: () => {
            if (orchestratorRef.current) {
                orchestratorRef.current.executeCommand(getCommands()[4].children[2]);
            }
        }
    },
    {
        icon: <Heading3Icon />,
        name: "Heading 3",
        func: () => {
            if (orchestratorRef.current) {
                orchestratorRef.current.executeCommand(getCommands()[4].children[3]);
            }
        }
    },
    {
        icon: <ListIcon />,
        name: "Bullet List",
        func: () => {
            if (orchestratorRef.current) {
                orchestratorRef.current.executeCommand(getCommands()[14]);
            }
        }
    },
    {
        name: "Numbered List",
        icon: <ListOrderedIcon />,
        func: () => {
            if (orchestratorRef.current) {
                orchestratorRef.current.executeCommand(getCommands()[15]);
            }
        }   
    }
  ];

  return (
    <div className="flex w-full flex-col">
        <Dialog open={URLWindow} onOpenChange={setURLWindow}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Insert image</DialogTitle>
                </DialogHeader>
                <Input value={imageURL} onChange={(e) => setImageURL(e.target.value)} placeholder="https://" autoFocus />
                <DialogFooter>
                    <Button variant="outline" onClick={() => setURLWindow(false)}>Cancel</Button>
                    <Button disabled={!imageURL} onClick={() => {
                        onChange({target: {value: `${value}\n![](${imageURL})`}});
                        setImageURL("");
                        setURLWindow(false);
                    }}>Insert</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        <div className="flex items-center gap-1 border-b bg-muted/40 px-3 py-2">
            {
                iconFuncs.map((item, index) => (
                    <Tooltip key={index}>
                        <TooltipTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground [&_svg]:size-4" onClick={item.func} aria-label={item.name}>
                                {item.icon}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{item.name}</TooltipContent>
                    </Tooltip>
                ))
            }
        </div>
        <div className="grid min-h-[60vh] md:grid-cols-2">
            <Textarea
                ref={textareaRef}
                value={value}
                onChange={onChange}
                onKeyDown={onKeyDown}
                className="min-h-[60vh] resize-none rounded-none border-0 p-5 font-mono text-[13px] leading-relaxed shadow-none focus-visible:ring-0"
                onPaste={async (e) => {
                    const items = e.clipboardData.items;
                    for (const item of items) {
                        if (item.type.startsWith('image/')) {
                            const file = item.getAsFile();
                            const res = await supabaseCtx.upload(`public/${crypto.randomUUID()}`, file);
                            if (typeof res !== 'string' && res.error && !res.error.includes("already exists")) {
                                console.error("Error uploading image:");
                                return;
                            }
                            const markdownImage = `![${file.name}](${res})`;
                            onChange({target: {value: `${value}\n${markdownImage}`}});
                         }
                         if (item.type === "text/html") {
                            e.preventDefault();
                            item.getAsString((data) => {
                                const md = turndownRef.current.turndown(data)
                                onChange({target: {value: `${value}\n${md}`}});
                            });
                         }
                    }
                }}
            />
            <div className="min-w-0 border-t p-5 md:border-l md:border-t-0">
                <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Preview</div>
                <MarkdownWrapper>
                    {value}
                </MarkdownWrapper>
            </div>
        </div>
    </div>
  );
}
