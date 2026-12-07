"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import {
  Check, CheckCheck, FileText, Mic, MicOff, Paperclip, Phone, PhoneOff, Search,
  SendHorizontal, Smile, Square, Video, VideoOff,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/hooks/useSession";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/env";
import { getSocket } from "@/services/socket-client";
import { messagingService } from "../services/messaging-service";
import type { Conversation, Message, Participant } from "../types";

const ICE: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  // TURN configurable: ajouter NEXT_PUBLIC_TURN_URL/USER/PASS côté déploiement.
];

export function ChatWorkspace() {
  const { user } = useSession();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});
  const [online, setOnline] = useState<Record<string, boolean>>({});
  const [socketConnected, setSocketConnected] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  type CallSignal = { conversation_id: string; call_id?: string; type?: "AUDIO"|"VIDEO"; from_user_id?: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
  const [incomingCall, setIncomingCall] = useState<CallSignal | null>(null);
  const [call, setCall] = useState<{ active: boolean; video: boolean; callId?: string; conversationId?: string } | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStream = useRef<MediaStream | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const endCallRef = useRef<(notify?: boolean) => void>(() => {});

  const conversations = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => (await messagingService.listConversations()).items,
    refetchInterval: 15000,
  });

  const messages = useQuery({
    queryKey: ["messages", activeId],
    queryFn: async () => (activeId ? (await messagingService.listMessages(activeId)).items : []),
    enabled: !!activeId,
    refetchInterval: 3000,
  });

  const usersSearch = useQuery({
    queryKey: ["users-search", userQuery],
    queryFn: async () => (userQuery.length >= 2 ? messagingService.searchUsers(userQuery) : []),
    enabled: userQuery.length >= 2,
  });

  const active = useMemo(
    () => (conversations.data ?? []).find((c) => c.id === activeId) ?? null,
    [conversations.data, activeId],
  );

  const other = (conversation: Conversation): Participant | undefined =>
    conversation.participants.find((p) => p.id !== user?.id) ?? conversation.participants[0];

  const filtered = (conversations.data ?? []).filter((c) => {
    const p = other(c);
    const name = (p?.name ?? "").toLowerCase();
    const email = (p?.email ?? "").toLowerCase();
    const q = search.toLowerCase();
    return !search || name.includes(q) || email.includes(q);
  });

  // Socket
  useEffect(() => {
    const socket = getSocket();
    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    const onNew = (message: Message) => {
      queryClient.setQueryData<Message[]>(["messages", message.conversation_id], (old = []) =>
        old.some((m) => m.id === message.id) ? old : [...old, message],
      );
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (message.conversation_id === activeId && message.sender_id !== user?.id) {
        socket.emit("message:read", { conversation_id: activeId });
      }
    };
    const onUpdated = (message: Message) => {
      queryClient.setQueryData<Message[]>(["messages", message.conversation_id], (old = []) =>
        old.map((m) => (m.id === message.id ? message : m)),
      );
    };
    const onTyping = (data: {conversation_id:string;user_id:string;is_typing:boolean}) => {
      if (data.conversation_id !== activeId) return;
      setTypingUsers((prev) => ({ ...prev, [data.user_id]: data.is_typing }));
      if (data.is_typing) setTimeout(() => setTypingUsers((p) => ({ ...p, [data.user_id]: false })), 2500);
    };
    const onPresence = (data: {user_id:string;online:boolean}) => setOnline((prev) => ({ ...prev, [data.user_id]: data.online }));
    const onRead = () => void queryClient.invalidateQueries({ queryKey: ["messages", activeId] });

    socket.on("message:new", onNew);
    socket.on("message:updated", onUpdated);
    socket.on("message:typing", onTyping);
    socket.on("message:read", onRead);
    socket.on("presence:update", onPresence);
    socket.on("call:incoming", (data: CallSignal) => setIncomingCall(data));
    socket.on("call:accepted", async () => {
      // caller side receives accept; SDP answer handled separately
    });
    socket.on("call:rejected", () => { endCallRef.current(false); toast("Appel refusé", { tone: "info" }); });
    socket.on("call:ended", () => { endCallRef.current(false); toast("Appel terminé", { tone: "info" }); });
    socket.on("call:sdp-offer", async (data: CallSignal) => {
      if (!pcRef.current) return;
      if (!data.sdp) return;
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp));
      const answer = await pcRef.current.createAnswer();
      await pcRef.current.setLocalDescription(answer);
      socket.emit("call:sdp-answer", { conversation_id: data.conversation_id, call_id: data.call_id, sdp: answer });
    });
    socket.on("call:sdp-answer", async (data: CallSignal) => {
      if (!pcRef.current || !data.sdp) return;
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(data.sdp));
    });
    socket.on("call:ice-candidate", async (data: CallSignal) => {
      try { if (pcRef.current && data.candidate) await pcRef.current.addIceCandidate(new RTCIceCandidate(data.candidate)); } catch { /* ignore */ }
    });

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("message:new", onNew);
      socket.off("message:updated", onUpdated);
      socket.off("message:typing", onTyping);
      socket.off("message:read", onRead);
      socket.off("presence:update", onPresence);
      socket.off("call:incoming");
      socket.off("call:accepted");
      socket.off("call:rejected");
      socket.off("call:ended");
      socket.off("call:sdp-offer");
      socket.off("call:sdp-answer");
      socket.off("call:ice-candidate");
    };
  }, [activeId, queryClient, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activeId) return;
    const socket = getSocket();
    socket.emit("conversation:join", { conversation_id: activeId });
    socket.emit("message:read", { conversation_id: activeId });
  }, [activeId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.data]);

  const createConversation = useMutation({
    mutationFn: messagingService.createConversation,
    onSuccess: (conversation) => {
      setUserQuery("");
      setActiveId(conversation.id);
      void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const pushMessage = (msg: Message) => {
    if (!activeId) return;
    queryClient.setQueryData<Message[]>(["messages", activeId], (old = []) =>
      old.some((m) => m.id === msg.id) ? old : [...old, msg],
    );
    void queryClient.invalidateQueries({ queryKey: ["messages", activeId] });
    void queryClient.invalidateQueries({ queryKey: ["conversations"] });
  };

  const uploadFiles = async (files: File[]) => {
    const uploaded: string[] = [];
    for (const file of files) {
      const doc = await messagingService.uploadAttachment(file);
      uploaded.push((doc as { id: string }).id);
    }
    return uploaded;
  };

  const send = async () => {
    const body = draft.trim();
    if ((!body && pendingFiles.length === 0) || !activeId) return;
    const socket = getSocket();
    const files = [...pendingFiles];
    setDraft("");
    setPendingFiles([]);
    setShowEmoji(false);

    try {
      setUploading(files.length > 0);
      const attachmentIds = files.length > 0 ? await uploadFiles(files) : [];
      setUploading(false);

      if (!socket.connected) {
        const msg = await messagingService.sendMessage(activeId, body, attachmentIds);
        pushMessage(msg);
        return;
      }

      socket.emit("message:send", { conversation_id: activeId, body, attachment_document_ids: attachmentIds }, async (resp: {ok?:boolean; error?:string; message?: Message}) => {
        if (!resp?.ok) {
          try {
            const msg = await messagingService.sendMessage(activeId, body, attachmentIds);
            pushMessage(msg);
          } catch {
            toast(resp?.error || "Envoi impossible", { tone: "error" });
          }
          return;
        }
        if (resp.message) pushMessage(resp.message);
        else void queryClient.invalidateQueries({ queryKey: ["messages", activeId] });
      });
      socket.emit("message:typing", { conversation_id: activeId, is_typing: false });
    } catch {
      setUploading(false);
      toast("Envoi impossible", { tone: "error" });
    }
  };

  const onPickFiles = (files: FileList | null) => {
    const list = files ? Array.from(files) : [];
    if (!list.length) return;
    setPendingFiles((prev) => [...prev, ...list].slice(0, 5));
    toast(`${list.length} fichier(s) sélectionné(s)`, { tone: "info" });
  };

  const startRecording = async () => {
    if (!activeId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm" });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        if (blob.size < 1000) return;
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
        try {
          setUploading(true);
          const ids = await uploadFiles([file]);
          setUploading(false);
          const socket = getSocket();
          if (socket.connected) {
            socket.emit("message:send", { conversation_id: activeId, body: "", attachment_document_ids: ids }, async (resp: {ok?:boolean; message?: Message; error?:string}) => {
              if (resp?.ok && resp.message) pushMessage(resp.message);
              else {
                try { pushMessage(await messagingService.sendMessage(activeId, "", ids)); } catch { toast("Envoi vocal impossible", { tone: "error" }); }
              }
            });
          } else {
            pushMessage(await messagingService.sendMessage(activeId, "", ids));
          }
        } catch {
          setUploading(false);
          toast("Envoi du message vocal impossible", { tone: "error" });
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      toast("Microphone non disponible", { tone: "error" });
    }
  };

  const stopRecording = () => {
    try { mediaRecorderRef.current?.stop(); } catch {}
    setRecording(false);
  };

  const onDraftChange = (value: string) => {
    setDraft(value);
    if (activeId) getSocket().emit("message:typing", { conversation_id: activeId, is_typing: value.length > 0 });
  };

  const setupPeer = async (conversationId: string, callId: string | undefined, video: boolean) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
    localStream.current = stream;
    if (localVideo.current) localVideo.current.srcObject = stream;
    const pc = new RTCPeerConnection({ iceServers: ICE });
    pcRef.current = pc;
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.ontrack = (event) => { if (remoteVideo.current) remoteVideo.current.srcObject = event.streams[0]; };
    pc.onicecandidate = (event) => {
      if (event.candidate) getSocket().emit("call:ice-candidate", { conversation_id: conversationId, call_id: callId, candidate: event.candidate });
    };
    return pc;
  };

  const startCall = async (video: boolean) => {
    if (!activeId) return;
    try {
      const socket = getSocket();
      socket.emit("call:initiate", { conversation_id: activeId, type: video ? "VIDEO" : "AUDIO" }, async (resp: {ok?:boolean; call_id?:string}) => {
        if (!resp?.ok) return toast("Impossible de lancer l'appel", { tone: "error" });
        const callId = resp.call_id;
        setCall({ active: true, video, callId, conversationId: activeId });
        const pc = await setupPeer(activeId, callId, video);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("call:sdp-offer", { conversation_id: activeId, call_id: callId, sdp: offer });
      });
    } catch {
      toast("Micro/caméra indisponible", { tone: "error" });
    }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;
    const data = incomingCall;
    setIncomingCall(null);
    try {
      const pc = await setupPeer(data.conversation_id, data.call_id, data.type === "VIDEO");
      setCall({ active: true, video: data.type === "VIDEO", callId: data.call_id, conversationId: data.conversation_id });
      getSocket().emit("call:accept", { conversation_id: data.conversation_id, call_id: data.call_id });
      // offer will arrive via call:sdp-offer
      void pc;
    } catch {
      toast("Impossible d'accepter l'appel", { tone: "error" });
    }
  };

  const rejectCall = () => {
    if (!incomingCall) return;
    getSocket().emit("call:reject", { conversation_id: incomingCall.conversation_id, call_id: incomingCall.call_id });
    setIncomingCall(null);
  };

  const endCall = (notify = true) => {
    if (notify && call?.conversationId) {
      getSocket().emit("call:end", { conversation_id: call.conversationId, call_id: call.callId });
    }
    pcRef.current?.close();
    pcRef.current = null;
    localStream.current?.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    setCall(null);
    setMicOn(true); setCamOn(true);
  };
  useEffect(() => { endCallRef.current = endCall; });

  const toggleMic = () => {
    localStream.current?.getAudioTracks().forEach((t) => (t.enabled = !t.enabled));
    setMicOn((v) => !v);
  };
  const toggleCam = () => {
    localStream.current?.getVideoTracks().forEach((t) => (t.enabled = !t.enabled));
    setCamOn((v) => !v);
  };

  const isTyping = activeId && Object.entries(typingUsers).some(([id, v]) => v && id !== user?.id);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Messagerie</span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Messages</h1>
          <p className="mt-2 text-sm text-muted">Une expérience de chat fluide, en temps réel.</p>
        </div>
        <div className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${socketConnected ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-surface-muted text-muted"}`}>
          <span className={`h-2 w-2 rounded-full ${socketConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
          {socketConnected ? "En ligne" : "Connexion..."}
        </div>
      </div>

      <AnimatePresence>
        {incomingCall && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed right-6 top-20 z-50 w-80 rounded-2xl border border-border bg-surface p-4 shadow-xl">
            <p className="text-sm font-semibold">Appel {incomingCall.type === "VIDEO" ? "vidéo" : "audio"} entrant</p>
            <p className="mt-1 text-xs text-muted">Conversation {incomingCall.conversation_id.slice(-6)}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="gradient" size="sm" onClick={acceptCall}><Phone className="h-4 w-4" /> Accepter</Button>
              <Button variant="outline" size="sm" onClick={rejectCall}><PhoneOff className="h-4 w-4" /> Refuser</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {call?.active && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-4xl rounded-2xl bg-surface p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{call.video ? "Appel vidéo" : "Appel audio"}</p>
                <Badge tone="success">En cours</Badge>
              </div>
              <div className={`mt-4 grid gap-3 ${call.video ? "md:grid-cols-2" : ""}`}>
                <div className="overflow-hidden rounded-xl bg-black/90">
                  <video ref={remoteVideo} autoPlay playsInline className="aspect-video w-full object-cover" />
                  <p className="p-2 text-center text-xs text-white/70">Interlocuteur</p>
                </div>
                {call.video && (
                  <div className="overflow-hidden rounded-xl bg-black/80">
                    <video ref={localVideo} autoPlay playsInline muted className="aspect-video w-full object-cover" />
                    <p className="p-2 text-center text-xs text-white/70">Vous</p>
                  </div>
                )}
                {!call.video && <video ref={localVideo} autoPlay muted className="hidden" />}
              </div>
              <div className="mt-4 flex justify-center gap-2">
                <Button variant="outline" size="icon" onClick={toggleMic} aria-label="Micro">{micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}</Button>
                {call.video && <Button variant="outline" size="icon" onClick={toggleCam} aria-label="Caméra">{camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}</Button>}
                <Button variant="danger" onClick={() => endCall(true)}><PhoneOff className="h-4 w-4" /> Raccrocher</Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Card className="flex h-[calc(100dvh-12rem)] min-h-[600px] flex-col overflow-hidden rounded-2xl border-border/70 p-0 shadow-sm lg:grid lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex max-h-[40%] min-h-0 flex-col border-b border-border bg-surface p-4 lg:max-h-none lg:border-b-0 lg:border-r">
          <div className="mb-1">
            <p className="px-1 text-xl font-semibold">Discussions</p>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-full bg-surface-muted/80 px-4">
            <Search className="h-4 w-4 text-muted" />
            <Input className="h-10 border-0 bg-transparent px-0 shadow-none focus:ring-0" placeholder="Rechercher dans Messenger" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher une conversation" />
          </div>
          <div className="mt-3">
            <Input className="rounded-full bg-surface-muted/50" placeholder="Démarrer une nouvelle discussion..." value={userQuery} onChange={(e) => setUserQuery(e.target.value)} aria-label="Rechercher un utilisateur" />
            {usersSearch.data && usersSearch.data.length > 0 && (
              <div className="mt-2 space-y-1 rounded-xl border border-border p-2">
                {usersSearch.data.map((p) => (
                  <button key={p.id} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-surface-muted" onClick={() => createConversation.mutate(p.id)}>
                    <Avatar className="h-7 w-7"><AvatarFallback className="text-[10px]">{p.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="truncate text-muted">{p.role}</p></div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="space-y-1">
              {filtered.map((conversation) => {
                const p = other(conversation);
                const selected = activeId === conversation.id;
                return (
                  <button key={conversation.id} onClick={() => setActiveId(conversation.id)} className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all", selected ? "bg-primary/10 dark:bg-primary/15" : "hover:bg-surface-muted/80")}>
                    <div className="relative shrink-0">
                      <Avatar className="h-11 w-11 overflow-hidden">{p?.avatar_url ? <img src={p.avatar_url} alt={p?.name ?? "Avatar"} className="h-full w-full object-cover" /> : <AvatarFallback className={cn("text-sm", selected ? "bg-primary text-white" : "bg-primary-soft text-primary")}>{(p?.name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>}</Avatar>
                      {p && online[p.id] && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-surface" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={cn("truncate text-[15px]", conversation.unread_count > 0 ? "font-semibold text-foreground" : "font-medium")}>{p?.name}</p>
                        <span className="shrink-0 text-[11px] text-muted">{conversation.last_message_at ? new Date(conversation.last_message_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p className={cn("truncate text-xs", conversation.unread_count > 0 ? "font-medium text-foreground" : "text-muted")}>{conversation.last_message_text ?? "Dites bonjour 👋"}</p>
                        {conversation.unread_count > 0 && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">{conversation.unread_count}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
              {!filtered.length && <p className="px-2 py-8 text-center text-xs text-muted">Aucune conversation. Recherchez un utilisateur pour démarrer.</p>}
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {active ? (
            <>
              <div className="flex items-center justify-between border-b border-border bg-surface/95 px-5 py-3 backdrop-blur">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10 overflow-hidden">
                      {other(active)?.avatar_url ? <img src={other(active)?.avatar_url ?? ""} alt={other(active)?.name ?? "Avatar"} className="h-full w-full object-cover" /> : <AvatarFallback className="bg-gradient-to-br from-primary to-violet-500 text-white">{(other(active)?.name ?? "?").slice(0, 2).toUpperCase()}</AvatarFallback>}
                    </Avatar>
                    {(() => { const o = other(active); return o?.id && online[o.id] ? <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface" /> : null; })()}
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold">{other(active)?.name ?? "Conversation"}</p>
                    <p className="text-xs text-muted">{isTyping ? <span className="text-primary">écrit...</span> : ((() => { const o = other(active); return o?.id && online[o.id] ? "Actif maintenant" : "Hors ligne"; })())}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" aria-label="Appel audio" onClick={() => startCall(false)}><Phone className="h-5 w-5" /></Button>
                  <Button variant="ghost" size="icon" className="rounded-full text-primary hover:bg-primary/10" aria-label="Appel vidéo" onClick={() => startCall(true)}><Video className="h-5 w-5" /></Button>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[linear-gradient(180deg,rgba(0,0,0,0.01),transparent)] p-5">
                {(messages.data ?? []).map((message, index) => {
                  const mine = message.sender_id === user?.id;
                  const seen = mine && (active?.participants ?? []).some((p) => p.id !== user?.id && message.read_by.includes(p.id));
                  return (
                    <motion.div key={message.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.01, 0.2) }} className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start")}>
                      {!mine && (
                        <Avatar className="h-7 w-7 shrink-0 overflow-hidden">
                          {other(active)?.avatar_url ? <img src={other(active)?.avatar_url ?? ""} alt="" className="h-full w-full object-cover" /> : <AvatarFallback className="bg-primary-soft text-[10px] text-primary">{(other(active)?.name ?? "?").slice(0,2).toUpperCase()}</AvatarFallback>}
                        </Avatar>
                      )}
                      <div className={cn("max-w-[72%] rounded-3xl px-4 py-2.5 text-[14px] leading-relaxed shadow-sm", mine ? "rounded-br-lg bg-primary text-white" : "rounded-bl-lg bg-surface-muted/90 text-foreground")}>
                        {message.reply_to_id && <p className={cn("mb-1 truncate rounded px-2 py-1 text-[10px]", mine ? "bg-white/15" : "bg-black/5")}>Réponse à un message</p>}
                        {message.body && <p className={message.deleted_at ? "italic opacity-70" : ""}>{message.deleted_at ? "Message supprimé" : message.body}</p>}
                        {!message.deleted_at && message.attachments?.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {message.attachments.map((att) => {
                              const url = `${API_BASE_URL}/documents/${att.document_id}/download`;
                              const isImage = (att.mime_type || "").startsWith("image/");
                              const isAudio = (att.mime_type || "").startsWith("audio/") || att.filename.endsWith(".webm");
                              if (isImage) {
                                return (
                                  <a key={att.document_id} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-white/10">
                                    <img src={url} alt={att.filename} className="max-h-56 w-full object-cover" loading="lazy" />
                                    <span className={cn("block px-2 py-1 text-[10px]", mine ? "text-white/75" : "text-muted")}>{att.filename}</span>
                                  </a>
                                );
                              }
                              if (isAudio) {
                                return (
                                  <div key={att.document_id} className={cn("rounded-lg p-2", mine ? "bg-white/10" : "bg-black/5") }>
                                    <p className={cn("mb-1 text-[10px]", mine ? "text-white/75" : "text-muted")}>Message vocal</p>
                                    <audio controls preload="none" src={url} className="h-8 w-full max-w-[240px]" />
                                  </div>
                                );
                              }
                              return (
                                <a key={att.document_id} href={url} target="_blank" rel="noreferrer" className={cn("flex items-center gap-2 rounded-lg px-2 py-2 text-xs underline-offset-2 hover:underline", mine ? "bg-white/10" : "bg-black/5") }>
                                  <FileText className="h-4 w-4 shrink-0" />
                                  <span className="truncate">{att.filename}</span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                        <div className={cn("mt-1 flex items-center justify-end gap-1 text-[10px]", mine ? "text-white/70" : "text-muted")}>
                          <span>{new Date(message.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
                          {message.edited_at && <span>· modifié</span>}
                          {mine && (seen ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
                {isTyping && <p className="text-xs text-muted">En train d&apos;écrire...</p>}
                <div ref={bottomRef} />
              </div>

              <div className="border-t border-border p-4">
                {pendingFiles.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-2">
                    {pendingFiles.map((f, i) => (
                      <div key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted/60 px-2 py-1 text-xs">
                        <FileText className="h-3.5 w-3.5 text-muted" />
                        <span className="max-w-[180px] truncate">{f.name}</span>
                        <button type="button" className="text-muted hover:text-foreground" onClick={() => setPendingFiles((prev) => prev.filter((_, idx) => idx !== i))} aria-label="Retirer">×</button>
                      </div>
                    ))}
                  </div>
                )}
                {showEmoji && (
                  <div className="mb-2 overflow-hidden rounded-xl border border-border shadow-sm">
                    <EmojiPicker
                      onEmojiClick={(emojiData) => { setDraft((d) => d + emojiData.emoji); }}
                      theme={Theme.AUTO}
                      width="100%"
                      height={360}
                      searchPlaceholder="Rechercher un emoji..."
                      previewConfig={{ showPreview: false }}
                      lazyLoadEmojis
                    />
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <label className={`relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary hover:bg-primary/10 ${uploading || recording ? "pointer-events-none opacity-50" : ""}`} aria-label="Joindre un fichier" title="Joindre un fichier">
                    <Paperclip className="h-5 w-5" />
                    {pendingFiles.length > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] text-white">{pendingFiles.length}</span>}
                    <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => { onPickFiles(e.target.files); e.currentTarget.value = ""; }} accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.csv,.webp,.png,.jpg,.jpeg,.gif,.mp3,.wav,.m4a,.ogg,.mp4" />
                  </label>
                  <Button variant="ghost" size="icon" aria-label={recording ? "Arrêter l'enregistrement" : "Message vocal"} onClick={recording ? stopRecording : startRecording} disabled={uploading} className={cn("h-10 w-10 shrink-0 rounded-full", recording ? "bg-red-50 text-red-500 hover:bg-red-100" : "text-primary hover:bg-primary/10")}>
                    {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
                  </Button>
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-surface-muted/80 px-4 py-1.5">
                    <Input className="h-9 min-w-0 border-0 bg-transparent px-0 shadow-none focus:ring-0" placeholder={recording ? "Enregistrement vocal en cours..." : "Aa"} value={draft} onChange={(e) => onDraftChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }} aria-label="Message" disabled={recording} />
                    <button type="button" className="shrink-0 rounded-full p-1 text-primary hover:bg-primary/10" aria-label="Emoji" onClick={() => setShowEmoji((v) => !v)}><Smile className="h-5 w-5" /></button>
                  </div>
                  <Button size="icon" className="h-10 w-10 shrink-0 rounded-full" aria-label="Envoyer" onClick={() => void send()} disabled={uploading || recording || (!draft.trim() && pendingFiles.length === 0)}>
                    <SendHorizontal className="h-4 w-4" />
                  </Button>
                </div>
                <p className="mt-2 px-2 text-[10px] text-muted">{uploading ? "Envoi du fichier en cours..." : recording ? "Enregistrement vocal en cours..." : "Entrée pour envoyer"}</p>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-10 text-center text-sm text-muted">
              Sélectionnez une conversation ou recherchez un utilisateur pour démarrer.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
