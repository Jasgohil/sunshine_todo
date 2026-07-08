import { Router, Response } from 'express';
import { authMiddleware, AuthenticatedRequest } from '../middleware/authMiddleware';
import { Database } from '../services/db';
import { CalendarEvent } from '../types';
import * as z from 'zod';

const router = Router();

// Zod validation schemas
const eventCreateSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  startTime: z.string().min(1, 'Start time is required'),
  endTime: z.string().optional(),
  category: z.enum(['Work', 'Personal', 'Study', 'Health', 'Social']),
  color: z.string().default('#F5C518'),
  reminder: z.boolean().default(true),
});

// Apply auth middleware to all calendar routes
router.use(authMiddleware as any);

// GET /api/events — Get all events for user (with optional month/year filter)
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const uid = req.user!.uid;
  const { month, year } = req.query; // optional filters
  try {
    let userEvents = await Database.events.find({ uid });
 
     if (month && year) {
       // Filter by YYYY-MM prefix
       const prefix = `${year}-${String(month).padStart(2, '0')}`;
       userEvents = userEvents.filter(e => e.date.startsWith(prefix));
     }

    return res.json(userEvents);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve events' });
  }
});

// POST /api/events — Create an event
router.post('/', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const uid = req.user!.uid;
  try {
    const validation = eventCreateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.format() });
    }

    const data = validation.data;
    const newEvent: CalendarEvent = {
      id: 'event-' + Math.random().toString(36).substr(2, 9),
      uid,
      title: data.title,
      description: data.description,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      category: data.category,
      color: data.color,
      reminder: data.reminder,
    };
 
    await Database.events.insertOne(newEvent);
 
     return res.status(201).json(newEvent);
   } catch (error) {
    return res.status(500).json({ error: 'Failed to create event' });
  }
});

// PUT /api/events/:eventId — Update an event
router.put('/:eventId', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const uid = req.user!.uid;
  const { eventId } = req.params;
  try {
    const validation = eventCreateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ error: validation.error.format() });
    }

    const data = validation.data;
    const existingEvent = await Database.events.findOne({ id: eventId, uid });
 
     if (!existingEvent) {
       return res.status(404).json({ error: 'Event not found' });
     }
 
     const updatedEvent: CalendarEvent = {
      ...existingEvent,
       title: data.title,
       description: data.description,
       date: data.date,
       startTime: data.startTime,
       endTime: data.endTime,
       category: data.category,
       color: data.color,
       reminder: data.reminder,
     };
 
    await Database.events.updateOne({ id: eventId, uid }, { $set: updatedEvent });
 
     return res.json(updatedEvent);
   } catch (error) {
    return res.status(500).json({ error: 'Failed to update event' });
  }
});

// DELETE /api/events/:eventId — Delete an event
router.delete('/:eventId', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const uid = req.user!.uid;
  const { eventId } = req.params;
  try {
    const deleted = await Database.events.deleteOne({ id: eventId, uid });

    if (!deleted) {
      return res.status(404).json({ error: 'Event not found' });
    }

    return res.json({ success: true, message: 'Event deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete event' });
  }
});

// GET /api/events/timeline — Chronological timeline of all events
router.get('/timeline', async (req: AuthenticatedRequest, res: Response): Promise<any> => {
  const uid = req.user!.uid;
  try {
    const userEvents = await Database.events.find({ uid });

    // Sort descending chronologically (newest first)
    const sorted = userEvents.sort((a, b) => {
      return `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`);
    });

    return res.json(sorted);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to retrieve timeline' });
  }
});

export default router;
