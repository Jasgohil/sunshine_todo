import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Heart, Sparkles, BookOpen, Trash2, Plus, Calendar, AlertCircle, Quote, Volume2, Upload, RefreshCw, Link, Music } from 'lucide-react';
import api from '../utils/api';

interface JazzyNote {
  id: string;
  content: string;
  scheduledDate: string;
  isPublished: boolean;
  createdAt: string;
}

interface Poem {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
}

interface JazzyMessage {
  id: string;
  content: string;
  createdAt: string;
}

interface MusicTune {
  id: 'rain' | 'lofi' | 'forest' | 'waves';
  label: string;
  url: string;
  isCustom: boolean;
  updatedAt: string;
}

const AdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'notes' | 'messages' | 'poems' | 'tunes'>('notes');
  const [notes, setNotes] = useState<JazzyNote[]>([]);
  const [poems, setPoems] = useState<Poem[]>([]);
  const [messages, setMessages] = useState<JazzyMessage[]>([]);
  const [tunes, setTunes] = useState<MusicTune[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states for Notes
  const [noteContent, setNoteContent] = useState('');
  const [noteDate, setNoteDate] = useState(new Date().toISOString().split('T')[0]);

  // Form states for Poems
  const [poemTitle, setPoemTitle] = useState('');
  const [poemContent, setPoemContent] = useState('');
  const [poemAuthor, setPoemAuthor] = useState('');

  // Form states for Heartfelt Messages
  const [messageContent, setMessageContent] = useState('');

  // Tunes management states
  const [editingTuneId, setEditingTuneId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [editingUrl, setEditingUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [notesRes, poemsRes, messagesRes, tunesRes] = await Promise.all([
        api.get('/jazzy/notes'),
        api.get('/jazzy/poems'),
        api.get('/jazzy/messages'),
        api.get('/jazzy/tunes')
      ]);
      setNotes(notesRes.data);
      setPoems(poemsRes.data);
      setMessages(messagesRes.data);
      setTunes(tunesRes.data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to load administrator data. Please check permissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim() || !noteDate) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jazzy/notes', {
        content: noteContent,
        scheduledDate: noteDate,
        isPublished: true
      });
      setNotes([res.data, ...notes]);
      setNoteContent('');
      setSuccess('Handwritten note scheduled successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create handwritten note.');
    }
  };

  const handleDeleteNote = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await api.delete(`/jazzy/notes/${id}`);
      setNotes(notes.filter((n) => n.id !== id));
      setSuccess('Note deleted successfully.');
    } catch (err) {
      setError('Failed to delete note.');
    }
  };

  const handleAddPoem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poemTitle.trim() || !poemContent.trim() || !poemAuthor.trim()) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jazzy/poems', {
        title: poemTitle,
        content: poemContent,
        author: poemAuthor
      });
      setPoems([res.data, ...poems]);
      setPoemTitle('');
      setPoemContent('');
      setPoemAuthor('');
      setSuccess('New rotating poem added successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create poem.');
    }
  };

  const handleDeletePoem = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await api.delete(`/jazzy/poems/${id}`);
      setPoems(poems.filter((p) => p.id !== id));
      setSuccess('Poem deleted successfully.');
    } catch (err) {
      setError('Failed to delete poem.');
    }
  };

  const handleAddMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageContent.trim()) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jazzy/messages', {
        content: messageContent
      });
      setMessages([res.data, ...messages]);
      setMessageContent('');
      setSuccess('Daily heartfelt message added successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create heartfelt message.');
    }
  };

  const handleDeleteMessage = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await api.delete(`/jazzy/messages/${id}`);
      setMessages(messages.filter((m) => m.id !== id));
      setSuccess('Heartfelt message deleted successfully.');
    } catch (err) {
      setError('Failed to delete message.');
    }
  };
  const handleUpdateTune = async (id: string, label: string, url: string) => {
    if (!label.trim() || !url.trim()) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jazzy/tunes', { id, label, url });
      setTunes(tunes.map((t) => (t.id === id ? res.data : t)));
      setEditingTuneId(null);
      setSuccess(`Music track "${label}" updated successfully!`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update music track.');
    }
  };

  const handleResetTune = async (id: string) => {
    if (!window.confirm('Are you sure you want to reset this track to its standard fallback?')) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jazzy/tunes/reset', { id });
      setTunes(tunes.map((t) => (t.id === id ? res.data : t)));
      setEditingTuneId(null);
      setSuccess(`Music track reset to standard fallback.`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reset music track.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, id: string, label: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      setError('File size exceeds the 50MB limit. Please select a smaller audio file.');
      return;
    }

    setUploadingFile(true);
    setError('');
    setSuccess('');

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Url = reader.result as string;
        const res = await api.post('/jazzy/tunes', { id, label, url: base64Url });
        setTunes(tunes.map((t) => (t.id === id ? res.data : t)));
        setSuccess(`Audio file uploaded and updated for "${label}" successfully!`);
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to upload audio file.');
      } finally {
        setUploadingFile(false);
      }
    };
    reader.onerror = () => {
      setError('Failed to read audio file.');
      setUploadingFile(false);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-5xl mx-auto pb-16 relative">
      {/* Background aurora effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[5%] left-[20%] w-[300px] h-[300px] rounded-full bg-sunshine-gold/5 blur-[100px]" />
      </div>

      <div className="relative z-10 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sunshine-gold/10 rounded-2xl border border-sunshine-gold/20 text-sunshine-gold">
            <ShieldCheck size={22} className="fill-sunshine-gold/5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-sunshine-textNearWhite tracking-tight">
              Admin Portal
            </h1>
            <p className="text-xs text-sunshine-textMuted mt-0.5">
              Manage handwritten daily notes, daily heartfelt messages, rotating poetry selections, and ambient music tracks.
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-border/60">
          <button
            onClick={() => setActiveTab('notes')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
              activeTab === 'notes'
                ? 'border-sunshine-gold text-sunshine-gold'
                : 'border-transparent text-sunshine-textMuted hover:text-sunshine-textNearWhite'
            }`}
          >
            <Heart size={16} />
            <span>Jazzy's Handwritten Notes</span>
          </button>
          <button
            onClick={() => setActiveTab('messages')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
              activeTab === 'messages'
                ? 'border-sunshine-gold text-sunshine-gold'
                : 'border-transparent text-sunshine-textMuted hover:text-sunshine-textNearWhite'
            }`}
          >
            <Quote size={16} />
            <span>Daily Heartfelt Messages</span>
          </button>
          <button
            onClick={() => setActiveTab('poems')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
              activeTab === 'poems'
                ? 'border-sunshine-gold text-sunshine-gold'
                : 'border-transparent text-sunshine-textMuted hover:text-sunshine-textNearWhite'
            }`}
          >
            <BookOpen size={16} />
            <span>Rotating Poems</span>
          </button>
          <button
            onClick={() => setActiveTab('tunes')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${
              activeTab === 'tunes'
                ? 'border-sunshine-gold text-sunshine-gold'
                : 'border-transparent text-sunshine-textMuted hover:text-sunshine-textNearWhite'
            }`}
          >
            <Volume2 size={16} />
            <span>Ambient Music Tunes</span>
          </button>
        </div>

        {/* Feedback Messages */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2"
            >
              <AlertCircle size={16} />
              <span>{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-2xl bg-green-500/10 border border-green-500/20 text-green-400 text-xs flex items-center gap-2"
            >
              <Sparkles size={16} className="text-sunshine-gold animate-pulse" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sunshine-gold"></div>
          </div>
        ) : activeTab === 'tunes' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {['rain', 'lofi', 'forest', 'waves'].map((soundId) => {
              const tune = tunes.find((t) => t.id === soundId) || {
                id: soundId as any,
                label: soundId === 'rain' ? 'Rain Shower' : soundId === 'lofi' ? 'Deep Lo-Fi' : soundId === 'forest' ? 'Quiet Forest' : 'Ocean Waves',
                url: '',
                isCustom: false,
                updatedAt: ''
              };

              const isEditing = editingTuneId === soundId;

              // Select matching icons
              const getIcon = () => {
                switch(soundId) {
                  case 'rain': return <Volume2 size={24} className="text-blue-400" />;
                  case 'lofi': return <Music size={24} className="text-sunshine-gold" />;
                  case 'forest': return <Volume2 size={24} className="text-emerald-400" />;
                  case 'waves': return <Volume2 size={24} className="text-cyan-400" />;
                  default: return <Volume2 size={24} />;
                }
              };

              return (
                <div key={soundId} className="p-6 rounded-3xl bg-card border border-border/60 shadow-xl flex flex-col justify-between gap-6 hover:border-sunshine-gold/20 transition-all duration-300">
                  <div className="space-y-4">
                    {/* Card Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-[#181818] rounded-2xl border border-border/40">
                          {getIcon()}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-sunshine-textNearWhite capitalize">{tune.label}</h4>
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border mt-1 inline-block ${
                            tune.isCustom 
                              ? 'bg-sunshine-gold/10 text-sunshine-gold border-sunshine-gold/25' 
                              : 'bg-white/5 text-sunshine-textMuted border-white/10'
                          }`}>
                            {tune.isCustom ? 'Custom Track' : 'Standard Fallback'}
                          </span>
                        </div>
                      </div>

                      {tune.isCustom && (
                        <button
                          onClick={() => handleResetTune(soundId)}
                          className="p-2 bg-[#181818] border border-border/40 text-sunshine-textMuted hover:text-sunshine-orange rounded-xl hover:border-sunshine-orange/30 transition-all"
                          title="Reset to default track"
                        >
                          <RefreshCw size={14} />
                        </button>
                      )}
                    </div>

                    {/* Audio Preview element */}
                    {tune.url && (
                      <div className="space-y-1.5 p-3 rounded-2xl bg-[#141414] border border-border/30">
                        <span className="text-[9px] font-bold text-sunshine-textMuted uppercase tracking-wider block">Live Preview:</span>
                        <audio src={tune.url} controls className="w-full h-8 bg-transparent custom-audio-player text-xs" />
                      </div>
                    )}

                    {/* Inline Editor */}
                    {isEditing ? (
                      <div className="space-y-3 pt-3 border-t border-border/40">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-sunshine-textMuted uppercase">Track Label</label>
                          <input
                            type="text"
                            value={editingLabel}
                            onChange={(e) => setEditingLabel(e.target.value)}
                            placeholder="e.g. Rainy Mood"
                            className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2 text-xs text-sunshine-textNearWhite focus:outline-none focus:border-sunshine-gold/60"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-sunshine-textMuted uppercase">Audio URL</label>
                          <input
                            type="text"
                            value={editingUrl}
                            onChange={(e) => setEditingUrl(e.target.value)}
                            placeholder="https://example.com/audio.mp3"
                            className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2 text-xs text-sunshine-textNearWhite focus:outline-none focus:border-sunshine-gold/60"
                          />
                        </div>

                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateTune(soundId, editingLabel, editingUrl)}
                            className="flex-1 py-2 rounded-xl bg-gradient-to-r from-sunshine-gold to-sunshine-orange text-black font-bold text-[11px] hover:shadow-md transition-all cursor-pointer"
                          >
                            Save Track
                          </button>
                          <button
                            onClick={() => setEditingTuneId(null)}
                            className="px-3 py-2 rounded-xl bg-[#181818] border border-border/40 text-sunshine-textNearWhite font-bold text-[11px] hover:bg-card transition-all cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-sunshine-textMuted truncate max-w-xs" title={tune.url}>
                        <span className="font-bold text-sunshine-textNearWhite">Source URL:</span> {tune.url ? (tune.url.startsWith('data:') ? 'Custom Uploaded Audio File' : tune.url) : 'Using default loop'}
                      </div>
                    )}
                  </div>

                  {/* Actions Row */}
                  {!isEditing && (
                    <div className="flex gap-3 pt-3 border-t border-border/30">
                      {/* Paste URL Trigger */}
                      <button
                        onClick={() => {
                          setEditingTuneId(soundId);
                          setEditingLabel(tune.label);
                          setEditingUrl(tune.url.startsWith('data:') ? '' : tune.url);
                        }}
                        className="flex-1 py-2 rounded-xl bg-[#181818] border border-border/40 hover:border-sunshine-gold/30 hover:text-sunshine-gold text-sunshine-textNearWhite font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Link size={12} />
                        <span>Link Audio URL</span>
                      </button>

                      {/* File Upload Trigger */}
                      <label className={`flex-1 py-2 rounded-xl bg-[#181818] border border-border/40 hover:border-sunshine-gold/30 hover:text-sunshine-gold text-sunshine-textNearWhite font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${uploadingFile ? 'opacity-50 cursor-wait' : ''}`}>
                        <Upload size={12} />
                        <span>{uploadingFile ? 'Uploading...' : 'Upload File'}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => handleFileChange(e, soundId, tune.label)}
                          className="hidden"
                          disabled={uploadingFile}
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create Column */}
            <div className="lg:col-span-1 space-y-6">
              <div className="p-6 rounded-3xl bg-card border border-border/60 shadow-xl">
                {activeTab === 'notes' && (
                  <form onSubmit={handleAddNote} className="space-y-4">
                    <h3 className="text-sm font-bold text-sunshine-gold uppercase tracking-wider flex items-center gap-1.5">
                      <Plus size={16} /> Write Note
                    </h3>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Scheduled Date</label>
                      <input
                        type="date"
                        value={noteDate}
                        onChange={(e) => setNoteDate(e.target.value)}
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Note Content</label>
                      <textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder="Write a personal, uplifting note here..."
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite h-48 resize-none focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sunshine-gold to-sunshine-orange hover:shadow-lg hover:shadow-sunshine-gold/15 text-black font-extrabold text-xs transition-all duration-200"
                    >
                      Schedule Note
                    </button>
                  </form>
                )}

                {activeTab === 'messages' && (
                  <form onSubmit={handleAddMessage} className="space-y-4">
                    <h3 className="text-sm font-bold text-sunshine-gold uppercase tracking-wider flex items-center gap-1.5">
                      <Plus size={16} /> Add Daily Message
                    </h3>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Message Content</label>
                      <textarea
                        value={messageContent}
                        onChange={(e) => setMessageContent(e.target.value)}
                        placeholder="Write an encouraging, warm daily message..."
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite h-48 resize-none focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sunshine-gold to-sunshine-orange hover:shadow-lg hover:shadow-sunshine-gold/15 text-black font-extrabold text-xs transition-all duration-200"
                    >
                      Add Daily Message
                    </button>
                  </form>
                )}

                {activeTab === 'poems' && (
                  <form onSubmit={handleAddPoem} className="space-y-4">
                    <h3 className="text-sm font-bold text-sunshine-gold uppercase tracking-wider flex items-center gap-1.5">
                      <Plus size={16} /> Add Poem
                    </h3>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Poem Title</label>
                      <input
                        type="text"
                        value={poemTitle}
                        onChange={(e) => setPoemTitle(e.target.value)}
                        placeholder="e.g. Ozymandias"
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Author</label>
                      <input
                        type="text"
                        value={poemAuthor}
                        onChange={(e) => setPoemAuthor(e.target.value)}
                        placeholder="e.g. Percy Bysshe Shelley"
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-sunshine-textMuted uppercase">Poem Body</label>
                      <textarea
                        value={poemContent}
                        onChange={(e) => setPoemContent(e.target.value)}
                        placeholder="Write the poem content (use newlines)..."
                        className="w-full bg-[#181818] border border-border/40 rounded-xl px-3 py-2.5 text-xs text-sunshine-textNearWhite h-48 resize-none focus:outline-none focus:border-sunshine-gold/60"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sunshine-gold to-sunshine-orange hover:shadow-lg hover:shadow-sunshine-gold/15 text-black font-extrabold text-xs transition-all duration-200"
                    >
                      Add Poem to Rotation
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* List Column */}
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 rounded-3xl bg-card/60 border border-border/40 backdrop-blur-md shadow-xl flex flex-col h-full min-h-[500px]">
                <h3 className="text-sm font-bold text-sunshine-textNearWhite uppercase tracking-wider mb-4">
                  {activeTab === 'notes' && 'Scheduled Notes History'}
                  {activeTab === 'messages' && 'Heartfelt Messages Pool'}
                  {activeTab === 'poems' && 'Poetry Catalog'}
                </h3>

                <div className="space-y-4 overflow-y-auto max-h-[600px] pr-1">
                  {activeTab === 'notes' && (
                    notes.length === 0 ? (
                      <p className="text-xs text-sunshine-textMuted italic text-center py-12">No scheduled notes found.</p>
                    ) : (
                      notes.map((note) => (
                        <div key={note.id} className="p-4 rounded-2xl bg-card border border-border/50 hover:border-sunshine-gold/20 transition-all flex items-start justify-between gap-4">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center gap-2 text-[10px] font-bold text-sunshine-gold">
                              <Calendar size={12} />
                              <span>Scheduled for: {note.scheduledDate}</span>
                            </div>
                            <p className="text-xs text-sunshine-textNearWhite/90 leading-relaxed whitespace-pre-line font-serif">
                              {note.content}
                            </p>
                          </div>
                          <button
                            onClick={() => handleDeleteNote(note.id)}
                            className="p-2 text-sunshine-textMuted hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-all self-start"
                            title="Delete note"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )
                  )}

                  {activeTab === 'messages' && (
                    messages.length === 0 ? (
                      <p className="text-xs text-sunshine-textMuted italic text-center py-12">No daily heartfelt messages found. Standard fallbacks will be used.</p>
                    ) : (
                      messages.map((msg) => (
                        <div key={msg.id} className="p-4 rounded-2xl bg-card border border-border/50 hover:border-sunshine-gold/20 transition-all flex items-start justify-between gap-4">
                          <div className="space-y-2 flex-1">
                            <p className="text-xs text-sunshine-textNearWhite/90 leading-relaxed italic font-serif">
                              "{msg.content}"
                            </p>
                          </div>
                          <button
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="p-2 text-sunshine-textMuted hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-all self-start"
                            title="Delete message"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )
                  )}

                  {activeTab === 'poems' && (
                    poems.length === 0 ? (
                      <p className="text-xs text-sunshine-textMuted italic text-center py-12">No poems found in catalog.</p>
                    ) : (
                      poems.map((poem) => (
                        <div key={poem.id} className="p-4 rounded-2xl bg-card border border-border/50 hover:border-rose-400/20 transition-all flex items-start justify-between gap-4">
                          <div className="space-y-2 flex-1">
                            <div className="space-y-0.5">
                              <h4 className="text-xs font-black text-sunshine-textNearWhite font-serif">{poem.title}</h4>
                              <span className="text-[10px] text-sunshine-textMuted font-bold uppercase tracking-wider block">— {poem.author}</span>
                            </div>
                            <p className="text-[11px] text-sunshine-textNearWhite/80 leading-relaxed italic whitespace-pre-line font-serif">
                              {poem.content}
                            </p>
                          </div>
                          <button
                            onClick={() => handleDeletePoem(poem.id)}
                            className="p-2 text-sunshine-textMuted hover:text-red-400 rounded-lg hover:bg-red-500/10 transition-all self-start"
                            title="Delete poem"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
