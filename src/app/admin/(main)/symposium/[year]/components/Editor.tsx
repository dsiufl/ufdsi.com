'use client';

import { useContext, useEffect, useState } from "react";
import { AgendaItem, type Speaker, type Symposium } from "@/types/db";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Overlay from "@/components/Overlay/Overlay";
import EditSpeakerOverlay from "./EditSpeakerOverlay";
import { Calendar, DeleteIcon, EllipsisIcon, PlusIcon } from "lucide-react";
import { Calendar as CalendarElement } from "@/components/ui/calendar";
import { Spinner } from "@/components/ui/spinner";
import { createUserClient } from "@/lib/supabase/client";
import NewSpeakerOverlay from "./NewSpeakerOverlay";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { AlertContext } from "@/app/AlertProvider";
import TableCellCustom from "./TableCellCustom";
import { PageHeader } from "../../../components/PageHeader";


const KeynoteSpeaker = ({ speaker, onClick }: { speaker: Speaker; onClick?: () => void }) => (
    <article 
      className="group cursor-pointer transition-all duration-300 mb-4 w-full"
      onClick={onClick}
    >
      <div className="rounded-2xl overflow-hidden border bg-card">
        <div className="md:flex">
          <div className="md:w-1/3 relative">
            <Image
              src={speaker.cover}
              alt={speaker.name}
              fill
              className="object-cover transition-transform duration-300"
              priority
              sizes="100%, 33vh"
            />
          </div>
          
          <div className="md:w-2/3 p-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              {speaker.name}
            </h2>
            
            <p className="text-lg text-muted-foreground mb-4 font-medium">
              {speaker.affiliation}
            </p>
            
            <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">
              {speaker.title}
            </h3>
            
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              {speaker.time} · {speaker.location}
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 line-clamp-4">
              {speaker.description}
            </p>
          </div>
        </div>
      </div>
    </article>
);
export default function Editor({symposium, speakers}: {
    symposium: Symposium,
    speakers: Speaker[],
}) {
    const alertCtx = useContext(AlertContext);
    const [keynote, setKeynote] = useState<Speaker | undefined>(speakers.find(s => s.id === symposium.keynote))
    const [newSpeakers, setNewSpeakers] = useState<Speaker[]>(speakers);
    const [newDate, setNewDate] = useState<Date>(new Date(symposium.date));
    const [diffs, setDiffs] = useState<Speaker[]>([]);
    const [changed, setChanged] = useState<boolean>(false);
    const [editSpeakerOverlay, setEditSpeakerOverlay] = useState<Speaker | undefined>(undefined);
    const [newSpeakerOverlay, setNewSpeakerOverlay] = useState<boolean>(false);
    const [saveState, setSaveState] = useState<"unsaved" | "saving" | "saved">("unsaved");
    const [agenda, setAgenda] = useState<AgendaItem[]>(symposium.agenda ?? []);
    const supabase = createUserClient();
    useEffect(() => {
        if (!symposium.agenda) {
            symposium.agenda = [];
        }
    }, [])
    useEffect(() => {
        const ogKeynote = speakers.find(s => s.id === symposium.keynote)
        if (newSpeakers !== speakers || keynote !== ogKeynote || symposium.agenda !== agenda) {
            console.log("changed")
            setChanged(true);
            setSaveState("unsaved");
        } else {
            setChanged(false);
        }
    }, [newSpeakers, keynote, speakers, symposium.keynote, agenda])


    return (
        <>
        <TooltipProvider>
        <PageHeader title={`Symposium ${symposium.year}`} />
        {
            newSpeakerOverlay && (
                <NewSpeakerOverlay
                    symposium={symposium.year} 
                    close={() => setNewSpeakerOverlay(false)} 
                    save={(speaker: Speaker) => {
                            setDiffs(prev => {
                                const idx = prev.findIndex(s => s.id === speaker.id);
                                if (idx !== -1) {
                                    prev[idx] = speaker;
                                    return prev;
                                }
                                return [...prev, speaker];
                            })
                        }}  
                />)
        }
        {
            editSpeakerOverlay && (
                <EditSpeakerOverlay 
                    save={(speaker: Speaker) => {
                        const exists = newSpeakers.find(s => s.id === speaker.id);
                        if (exists) {
                            setNewSpeakers(prev => {
                                prev.splice(prev.findIndex(s => s.id === speaker.id), 1);
                                return prev;
                            });
                        }
                        setDiffs(prev => {
                            const idx = prev.findIndex(s => s.id === speaker.id);
                            if (idx !== -1) {
                                prev[idx] = speaker;
                                return prev;
                            }
                            return [...prev, speaker];
                        })
                    }} 
                    speaker={editSpeakerOverlay} 
                    symposium={symposium.year} 
                    close={() => {setEditSpeakerOverlay(undefined)}}
                />
            )
        }
        <div className="pb-24">
            <div className="flex">
                <DropdownMenu modal={true}>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                            <Calendar />
                            {newDate.toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: '2-digit',
                            })}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <CalendarElement
                            mode="single"
                            defaultMonth={newDate}
                            className="!text-black"
                            selected={newDate}
                            
                            onSelect={(e) => {
                                if (e) {
                                    setNewDate(e);
                                    setChanged(true);
                                    setSaveState("unsaved");
                                }
                            }}
                        />
                        
                    </DropdownMenuContent>
                </DropdownMenu>
                
            </div>
            <h2 className="m-0 mb-3 mt-8 text-lg font-semibold">Keynote</h2>
            {keynote ? (
            <div className="flex flex-col items-center justify-center">
                <KeynoteSpeaker speaker={keynote} />
                <DropdownMenu modal={false} dir="ltr" >
                    <DropdownMenuTrigger asChild>
                        <Button>Edit</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => {
                            setEditSpeakerOverlay(keynote);
                        }}>
                            Edit speaker
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                            setKeynote(undefined)
                        }}>
                            Remove keynote
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            ) : 
            <div className="flex flex-col items-start gap-3">
                <p className="m-0 text-sm text-muted-foreground">No keynote speaker selected.</p>
                { newSpeakers.length > 0 && <Button>Select a keynote speaker</Button>}
            </div>
        }
        <div className="mb-3 mt-8 flex items-center justify-between">
            <h2 className="m-0 text-lg font-semibold">Speakers</h2>
            <Button variant="outline" size="sm" onClick={() => {
                setNewSpeakerOverlay(true);
            }}><PlusIcon /> Add speaker</Button>
        </div>
        {
            [...diffs, ...newSpeakers].length > 0 && 
                <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Affiliation</TableHead>
                            <TableHead>Title of Talk</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[...diffs, ...newSpeakers].filter(s => !s.deleted).map(speaker => (
                            <TableRow className="w-full" key={speaker.id}>
                                <TableCell>{speaker.name}</TableCell>
                                <TableCell>{speaker.affiliation}</TableCell>
                                <TableCell>{speaker.title}</TableCell>
                                <TableCell>{speaker.time}</TableCell>
                                <TableCell>{speaker.location}</TableCell>
                                <TableCell>
                                    <DropdownMenu modal={false}>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Speaker actions"><EllipsisIcon /></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuItem onClick={() => {
                                                setEditSpeakerOverlay(speaker)
                                            }}>
                                                Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                                setNewSpeakers(prev =>  prev.filter(s => s.id !== speaker.id))
                                                setDiffs(prev => {
                                                    if (prev.findIndex(s => s.id === speaker.id) !== -1) return prev; 
                                                    console.log("marking speaker as deleted:", speaker)
                                                    prev.push({...speaker, deleted: true})
                                                    return prev;
                                                })
                                            }}>
                                                Delete
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                                if (keynote && keynote.id === speaker.id) {
                                                    alertCtx.setAlert('error', "This speaker is currently the keynote. Please select a different keynote before setting this speaker as a regular speaker.")
                                                    const ogKeynote = speakers.find(s => s.id === symposium.keynote)
                                                    setKeynote(ogKeynote);
                                                    return;
                                                }
                                                setKeynote(speaker);
                                            }}>
                                                Set keynote
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                </div>
        }
        <h2 className="m-0 mb-3 mt-8 text-lg font-semibold">Agenda</h2>
        <div className="overflow-hidden rounded-xl border bg-card [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Time range</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                    
                {agenda && agenda.filter(item => !item.deleted).map((item) => (
                    <TableRow key={item.id}>
                        <TableCellCustom initialActive={item.new ?? false} initialValue={item.session} onSave={(value) => {
                            setAgenda(prev => prev.map(i => i.id === item.id ? {...i, session: value} : i))
                        }} />
                        <TableCellCustom initialValue={item.duration} onSave={(value) => {
                            setAgenda(prev => prev.map(i => i.id === item.id ? {...i, duration: value} : i))
                        }} />
                        <TableCellCustom initialValue={item.time_range} onSave={(value) => {
                            setAgenda(prev => prev.map(i => i.id === item.id ? {...i, time_range: value} : i))
                        }} />
                        <TableCellCustom initialValue={item.description} onSave={(value) => {
                            setAgenda(prev => prev.map(i => i.id === item.id ? {...i, description: value} : i))
                        }} />
                        <TableCell>
                        
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <DeleteIcon className="cursor-pointer" onClick={() => {
                                        setAgenda(prev => prev.map(i => i.id === item.id ? {...i, deleted: true} : i))
                                    }} />
                                </TooltipTrigger>
                                <TooltipContent>
                                    Delete this agenda item
                                </TooltipContent>
                            </Tooltip>
                        </TableCell>
                    </TableRow>
                ))}
                <TableRow>
                    <TableCell colSpan={5} >
                            <div className="flex w-full cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground" onClick={() => {
                            setAgenda(prev => [...prev, {
                                    id: Math.random().toString(36).slice(2, 9),
                                    session: "New session",
                                    duration: "1h",
                                    time_range: "10:00 - 11:00",
                                    description: "Description of the session",
                                    new: true,
                                }])
                            }}>
                                <PlusIcon />
                            </div>
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
        </div>
        {(diffs.length > 0 || changed) && saveState !== 'saved' && 
            <div className="fade-in fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border bg-background p-2 shadow-lg">
                {saveState === 'unsaved' ? 
                    <>
                    <Button onClick={() => {
                        setSaveState("saving")

                        const promises = [];
                        if (agenda !== symposium.agenda) {
                            const newAgenda = agenda.map(item => item.new ? {...item, new: undefined} : item).filter(item => !item.deleted);
                            const result = supabase.from('symposiums').update({agenda: newAgenda}).eq('id', symposium.id).then((data) => {
                                if (data.error) {
                                    setSaveState("unsaved");
                                    throw data.error.message;
                                } else symposium.agenda = agenda;
                            })
                            promises.push(result)              
                        }

                        if (diffs.length > 0) {
                            diffs.forEach((speaker) => {
                                if (speaker.deleted) {
                                    const result = supabase.from("speakers").delete().eq('id', speaker.id).single()
                                    promises.push(new Promise((resolve, reject) => {
                                        result.then((data) => {
                                            if (data.error) reject(data.error);
                                            else resolve(data)
                                        })
                                    }))
                                    return;
                                }
                                promises.push(new Promise(async (resolve, reject) => {
                                    if (speaker.cover.startsWith('blob:')) {
                                        const response = await fetch(speaker.cover);
                                        const blob = await response.blob();
                                        const { data,  error } = await supabase
                                            .storage
                                            .from('images')
                                            .upload(`speakers/${symposium.id}/cover_${Math.random().toString(36).slice(2, 9)}.jpg`, blob, {
                                                upsert: true,
                                                contentType: blob.type
                                            });
                                        if (error) {
                                            reject(error);
                                            return;
                                        }
                                        const { data: urlData } = supabase
                                            .storage
                                            .from('images')
                                            .getPublicUrl(data.path);
                                        speaker.cover = urlData.publicUrl;
                                    }
                                    if (speaker.affiliated_logo && speaker.affiliated_logo.startsWith('blob:')) {
                                        const response = await fetch(speaker.affiliated_logo);
                                        const blob = await response.blob();
                                        const { data, error } = await supabase
                                            .storage
                                            .from('images')
                                            .upload(`speakers/${symposium.id}/logo_${Math.random().toString(36).slice(2, 9)}.jpg`, blob, {
                                                upsert: true,
                                                contentType: blob.type
                                            });
                                        if (error) {
                                            reject(error);
                                            return;
                                        }
                                        const { data: urlData } = supabase
                                            .storage
                                            .from('images')
                                            .getPublicUrl(data.path);
                                        speaker.affiliated_logo = urlData.publicUrl;
                                    }
                                    if (speaker.id) {
                                        supabase
                                        .from('speakers')
                                        .update({
                                            name: speaker.name,
                                            affiliation: speaker.affiliation,
                                            title: speaker.title,
                                            description: speaker.description,
                                            cover: speaker.cover,
                                            time: speaker.time,
                                            location: speaker.location,
                                            symposium: symposium.year,
                                        })
                                        .eq('id', speaker.id).then((data) => {
                                            if (data.error) {
                                                reject(data.error);
                                            } else {
                                                resolve(data);
                                            }
                                        })
                                    } else {
                                        supabase
                                        .from('speakers')
                                        .insert({
                                            name: speaker.name,
                                            affiliation: speaker.affiliation,
                                            title: speaker.title,
                                            description: speaker.description,
                                            cover: speaker.cover,
                                            time: speaker.time,
                                            location: speaker.location,
                                            symposium: symposium.year,
                                        }).then((data) => {
                                            if (data.error) reject(data.error);
                                            else resolve(data)
                                        })
                                    }
                                }))
                            });
                            
                        }
                        Promise.all(promises).then(() => {
                            setSaveState("saved");
                        }).catch((error) => {
                            console.error("Error saving speakers:", error);
                            setSaveState("unsaved");
                        });

                        const ogKeynote = speakers.find(s => s.id === (symposium.keynote ?? ''));
                        if (keynote !== ogKeynote || newDate.getTime() !== new Date(symposium.date).getTime()) {
                            supabase
                                .from('symposiums')
                                .update({
                                    keynote: keynote ? keynote.id : null,
                                    date: newDate.toISOString(),
                                })
                                .eq('id', symposium.id)
                                .then((data) => {
                                    if (data.error) {
                                        console.error("Error saving keynote:", data.error);
                                        setSaveState("unsaved");
                                        return;
                                    }
                                    speakers = [...diffs,...newSpeakers];
                                    symposium.keynote = keynote ? keynote.id : null;
                                    symposium.date = newDate.toISOString() as unknown as Date;
                                    setSaveState("saved");
                                })
                        }
                        
                    }}>
                        Save
                    </Button>
                    <Button onClick={() => {
                        const ogKeynote = speakers.find(s => s.id === symposium.keynote)
                        if (keynote !== ogKeynote) setKeynote(ogKeynote);
                        if (newSpeakers !== speakers) setNewSpeakers(speakers);
                        if (newDate.getTime() !== new Date(symposium.date).getTime()) {
                            setNewDate(new Date(symposium.date));
                            setChanged(false);
                        }
                        if (agenda !== symposium.agenda) setAgenda(symposium.agenda ?? []);
                    }} variant="outline">Revert</Button>
                    </>
                    :
                    <Spinner /> 
                }
            </div>
        }
        </div>
        </TooltipProvider>
        </>
    )
}