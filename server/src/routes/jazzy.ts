import { Router, Response } from 'express';
import { authMiddleware, adminMiddleware, AuthenticatedRequest } from '../middleware/authMiddleware';
import { Database } from '../services/db';

const router = Router();

// Apply auth middleware to all jazzy routes
router.use(authMiddleware as any);

// ==========================================
// PUBLIC INSPIRATION ENDPOINTS
// ==========================================

// GET /api/jazzy/message — Get today's rotating heartfelt message
router.get('/message', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const messages = await Database.jazzyMessages.find();
    if (messages.length === 0) {
      return res.json({
        id: 'msg-default',
        content: "You are capable of doing amazing things, even on the days when it feels like just getting out of bed is a victory. Take a deep breath and take one tiny step forward. You've got this, Sunshine! ❤️"
      });
    }

    const today = new Date();
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
    const msgIdx = dayOfYear % messages.length;
    return res.json(messages[msgIdx]);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve daily message.' });
  }
});

// GET /api/jazzy/poem — Get today's rotating poem
router.get('/poem', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const poems = await Database.poems.find();
    if (poems.length === 0) {
      return res.json({
        id: 'poem-default',
        title: 'Hope is the thing with feathers',
        content: 'Hope is the thing with feathers\nThat perches in the soul,\nAnd sings the tune without the words,\nAnd never stops at all...',
        author: 'Emily Dickinson'
      });
    }

    const today = new Date();
    const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000);
    const poemIdx = dayOfYear % poems.length;
    return res.json(poems[poemIdx]);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve daily poem.' });
  }
});

// GET /api/jazzy/note — Get today's scheduled handwritten note, or the default note fallback
router.get('/note', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const notes = await Database.jazzyNotes.find();
    
    // Find note scheduled for today
    const todayNote = notes.find(n => n.scheduledDate === todayStr && n.isPublished);
    if (todayNote) {
      return res.json({
        id: todayNote.id,
        content: todayNote.content,
        isCustom: true
      });
    }

    // Default note fallback
    return res.json({
      id: 'note-default',
      content: "Hey there! Just wanted to send you a little reminder to stay hydrated, stretch your back, and take a 5-minute breather. You are doing so well, and I hope your day is filled with little moments of joy. Always cheering for you!\n\nWith love,\nJazzy ❤️",
      isCustom: false
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve daily handwritten note.' });
  }
});

// ==========================================
// ADMIN ENDPOINTS (ADMINS ONLY)
// ==========================================

// --- Jazzy Handwritten Notes ---
router.get('/notes', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const notes = await Database.jazzyNotes.find();
    const sorted = notes.sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));
    return res.json(sorted);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve notes.' });
  }
});

router.post('/notes', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { content, scheduledDate, isPublished } = req.body;
  if (!content || !scheduledDate) {
    return res.status(400).json({ error: 'Content and scheduled date are required.' });
  }
  try {
    const newNote = {
      id: 'note-' + Math.random().toString(36).substr(2, 9),
      content,
      scheduledDate,
      isPublished: isPublished !== undefined ? !!isPublished : true,
      createdAt: new Date().toISOString(),
    };
    await Database.jazzyNotes.insertOne(newNote);
    return res.status(201).json(newNote);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create note.' });
  }
});

router.delete('/notes/:id', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  try {
    const deleted = await Database.jazzyNotes.deleteOne({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Note not found.' });
    }
    return res.json({ success: true, message: 'Note deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete note.' });
  }
});

// --- Rotating Poems ---
router.get('/poems', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const poems = await Database.poems.find();
    return res.json(poems);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve poems.' });
  }
});

router.post('/poems', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { title, content, author } = req.body;
  if (!title || !content || !author) {
    return res.status(400).json({ error: 'Title, content, and author are required.' });
  }
  try {
    const newPoem = {
      id: 'poem-' + Math.random().toString(36).substr(2, 9),
      title,
      content,
      author,
      createdAt: new Date().toISOString(),
    };
    await Database.poems.insertOne(newPoem);
    return res.status(201).json(newPoem);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create poem.' });
  }
});

router.delete('/poems/:id', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  try {
    const deleted = await Database.poems.deleteOne({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Poem not found.' });
    }
    return res.json({ success: true, message: 'Poem deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete poem.' });
  }
});

// --- Daily Heartfelt Messages ---
router.get('/messages', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const messages = await Database.jazzyMessages.find();
    return res.json(messages);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve daily messages.' });
  }
});

router.post('/messages', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Content is required.' });
  }
  try {
    const newMessage = {
      id: 'msg-' + Math.random().toString(36).substr(2, 9),
      content,
      createdAt: new Date().toISOString(),
    };
    await Database.jazzyMessages.insertOne(newMessage);
    return res.status(201).json(newMessage);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create daily message.' });
  }
});

router.delete('/messages/:id', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.params;
  try {
    const deleted = await Database.jazzyMessages.deleteOne({ id });
    if (!deleted) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    return res.json({ success: true, message: 'Message deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete message.' });
  }
});

// --- Ambient Music Tunes ---
// GET /api/jazzy/tunes (All Users - Public read)
router.get('/tunes', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  try {
    const tunes = await Database.tunes.find();
    return res.json(tunes);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve ambient tunes.' });
  }
});

// POST /api/jazzy/tunes (Admin only)
router.post('/tunes', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id, label, url } = req.body;
  if (!id || !label || !url) {
    return res.status(400).json({ error: 'ID, label, and URL are required.' });
  }
  
  if (!['rain', 'lofi', 'forest', 'waves'].includes(id)) {
    return res.status(400).json({ error: 'Invalid tune ID. Must be rain, lofi, forest, or waves.' });
  }

  try {
    const existing = await Database.tunes.findOne({ id });
    const isCustom = true;
    const updatedAt = new Date().toISOString();

    if (existing) {
      const success = await Database.tunes.updateOne({ id }, {
        $set: { label, url, isCustom, updatedAt }
      });
      if (!success) {
        return res.status(500).json({ error: 'Failed to update ambient tune.' });
      }
      return res.json({ id, label, url, isCustom, updatedAt });
    } else {
      const newTune = { id, label, url, isCustom, updatedAt };
      await Database.tunes.insertOne(newTune);
      return res.status(201).json(newTune);
    }
  } catch (error) {
    return res.status(500).json({ error: 'Failed to save ambient tune.' });
  }
});

// POST /api/jazzy/tunes/reset (Admin only)
router.post('/tunes/reset', adminMiddleware as any, async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Tune ID is required.' });
  }

  const defaults: Record<string, { label: string, url: string }> = {
    rain: {
      label: 'Rain Shower',
      url: '/sounds/rain-shower.mp3'
    },
    lofi: {
      label: 'Deep Lo-Fi',
      url: '/sounds/lofi.mp3'
    },
    forest: {
      label: 'Quiet Forest',
      url: '/sounds/forest.mp3'
    },
    waves: {
      label: 'Ocean Waves',
      url: '/sounds/waves.mp3'
    }
  };

  const defaultTune = defaults[id];
  if (!defaultTune) {
    return res.status(400).json({ error: 'Invalid tune ID.' });
  }

  try {
    const success = await Database.tunes.updateOne({ id }, {
      $set: {
        label: defaultTune.label,
        url: defaultTune.url,
        isCustom: false,
        updatedAt: new Date().toISOString()
      }
    });
    if (!success) {
      return res.status(500).json({ error: 'Failed to reset ambient tune.' });
    }
    return res.json({ id, ...defaultTune, isCustom: false, updatedAt: new Date().toISOString() });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to reset ambient tune.' });
  }
});

export default router;
