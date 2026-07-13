import fs from 'fs';
import path from 'path';
import { MongoClient, Collection } from 'mongodb';
import { Task, CalendarEvent, JournalEntry, FocusSession, JazzyNote, Poem, User, JazzyMessage, MusicTune } from '../types';

const DB_FILE = path.join(process.cwd(), 'db.json');

export interface IDbCollection<T> {
  find(filter?: any): Promise<T[]>;
  findOne(filter: any): Promise<T | null>;
  insertOne(doc: T): Promise<T>;
  updateOne(filter: any, update: any): Promise<boolean>;
  deleteOne(filter: any): Promise<boolean>;
  insertMany(docs: T[]): Promise<void>;
  countDocuments(filter?: any): Promise<number>;
}

// In-memory filter evaluator for local JSON fallback
function matchesFilter(doc: any, filter: any): boolean {
  if (!filter) return true;
  for (const key in filter) {
    if (Object.prototype.hasOwnProperty.call(filter, key)) {
      const val = filter[key];
      if (val instanceof RegExp) {
        if (!val.test(doc[key])) return false;
      } else if (typeof val === 'object' && val !== null) {
        if ('$regex' in val) {
          const pattern = val.$regex;
          const options = val.$options || '';
          const regex = new RegExp(pattern, options);
          if (!regex.test(doc[key])) return false;
        } else {
          if (JSON.stringify(doc[key]) !== JSON.stringify(val)) return false;
        }
      } else {
        if (doc[key] !== val) return false;
      }
    }
  }
  return true;
}

// Implementation of IDbCollection wrapping a real MongoDB collection
class MongoDbCollection<T> implements IDbCollection<T> {
  constructor(private getCollection: () => Collection<any>) {}

  async find(filter: any = {}): Promise<T[]> {
    const docs = await this.getCollection().find(filter).toArray();
    return docs.map(d => {
      const { _id, ...rest } = d;
      return rest as unknown as T;
    });
  }

  async findOne(filter: any): Promise<T | null> {
    const doc = await this.getCollection().findOne(filter);
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return rest as unknown as T;
  }

  async insertOne(doc: T): Promise<T> {
    const docWithId = { ...doc } as any;
    if (docWithId.id) {
      docWithId._id = docWithId.id;
    } else if (docWithId.uid) {
      docWithId._id = docWithId.uid;
    }
    await this.getCollection().insertOne(docWithId);
    return doc;
  }

  async updateOne(filter: any, update: any): Promise<boolean> {
    const res = await this.getCollection().updateOne(filter, update);
    return res.modifiedCount > 0 || res.matchedCount > 0;
  }

  async deleteOne(filter: any): Promise<boolean> {
    const res = await this.getCollection().deleteOne(filter);
    return res.deletedCount > 0;
  }

  async insertMany(docs: T[]): Promise<void> {
    const docsWithId = docs.map((d: any) => {
      const copy = { ...d };
      if (copy.id) copy._id = copy.id;
      else if (copy.uid) copy._id = copy.uid;
      return copy;
    });
    if (docsWithId.length > 0) {
      await this.getCollection().insertMany(docsWithId);
    }
  }

  async countDocuments(filter: any = {}): Promise<number> {
    return await this.getCollection().countDocuments(filter);
  }
}

// Helper to manage JSON file structure and operations
class LocalJsonDb {
  public data: {
    users: (User & { passwordHash?: string })[];
    tasks: Task[];
    events: CalendarEvent[];
    journal: JournalEntry[];
    focus: FocusSession[];
    jazzyNotes: JazzyNote[];
    poems: Poem[];
    jazzyMessages?: JazzyMessage[];
    tunes?: MusicTune[];
    aiCache?: { key: string; value: any; updatedDate: string; }[];
  };

  constructor() {
    this.data = this.readLocal();
  }

  public readLocal() {
    if (!fs.existsSync(DB_FILE)) {
      const defaultDb = this.getDefaultDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2));
      return defaultDb;
    }
    try {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && parsed.users && !Array.isArray(parsed.users)) {
        parsed.users = Object.values(parsed.users);
      }
      return parsed;
    } catch (e) {
      console.error('⚠️ Error reading local db file, resetting to default:', e);
      const defaultDb = this.getDefaultDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb, null, 2));
      return defaultDb;
    }
  }

  public writeLocal() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error('❌ Error writing local db file:', err);
    }
  }

  private getDefaultDb() {
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    return {
      users: [
        {
          uid: 'mock-admin-uid',
          displayName: 'Sunshine Admin',
          email: 'ishika@sunshine.com',
          photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=Admin',
          isAdmin: false,
        },
        {
          uid: 'admin-jazz-uid',
          displayName: 'Jazzy Admin',
          email: 'jazz@sunshine.com',
          photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=Jazz',
          isAdmin: true,
        },
        {
          uid: 'mock-user-uid',
          displayName: 'Sunshine User',
          email: 'sunshine@example.com',
          photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=User',
          isAdmin: false,
        }
      ],
      tasks: [
        {
          id: 'task-1',
          uid: 'mock-admin-uid',
          title: 'Design high-fidelity dashboard layout',
          description: 'Ensure layout is fully responsive, dark-mode first with gold accents.',
          priority: 'high',
          status: 'active',
          dueDate: todayStr,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          subtasks: []
        },
        {
          id: 'task-2',
          uid: 'mock-admin-uid',
          title: 'Review weekly calendar timeline spec',
          description: 'Map category dots and event detail panel layout.',
          priority: 'medium',
          status: 'active',
          dueDate: todayStr,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          subtasks: []
        },
        {
          id: 'task-3',
          uid: 'mock-admin-uid',
          title: 'Refactor Auth context with Zod validation',
          priority: 'high',
          status: 'completed',
          dueDate: todayStr,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          subtasks: []
        }
      ],
      events: [
        {
          id: 'event-1',
          uid: 'mock-admin-uid',
          title: 'Productivity Design Sync',
          description: 'Align on layouts and assets with the client.',
          date: todayStr,
          startTime: '14:00',
          endTime: '15:00',
          category: 'Work',
          color: '#F5C518',
          reminder: true,
        },
        {
          id: 'event-2',
          uid: 'mock-admin-uid',
          title: 'Dental Checkup',
          date: tomorrowStr,
          startTime: '10:30',
          endTime: '11:30',
          category: 'Health',
          color: '#EF4444',
          reminder: true,
        },
        {
          id: 'event-3',
          uid: 'mock-admin-uid',
          title: 'Dinner with Jazzy ❤️',
          description: 'Reserve table at the garden bistro.',
          date: tomorrowStr,
          startTime: '19:30',
          endTime: '21:30',
          category: 'Social',
          color: '#FF8C42',
          reminder: false,
        }
      ],
      journal: [
        {
          id: 'journal-1',
          uid: 'mock-admin-uid',
          title: 'Finding quiet in the middle of chaos',
          content: '<h3>A Peaceful Afternoon</h3><p>Today was incredibly busy, but I managed to slip away for a 20-minute walk in the local garden. The sun was shining beautifully, casting long golden beams through the tree leaves. It reminded me of the core tagline: <i>"always leave room for a little sunshine."</i></p><p>I came back to my desk refreshed and managed to finish styling the core dashboard widgets. Tomorrow is all about integrating the calendar grids. One step at a time.</p>',
          mood: 'Grateful',
          createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
          updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        }
      ],
      focus: [],
      jazzyNotes: [
        {
          id: 'note-1',
          content: "Hey there! Just wanted to send you a little reminder to stay hydrated, stretch your back, and take a 5-minute breather. You are doing so well, and I hope your day is filled with little moments of joy. Always cheering for you!\n\nWith love,\nJazzy ❤️",
          scheduledDate: todayStr,
          isPublished: true,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'note-2',
          content: "Hello Sunshine! As you start your tasks today, remember that perfection is a myth. Just do your best, leave room for mistakes, and celebrate the tiny victories. I hope this note puts a little smile on your face!\n\nThinking of you,\nJazzy ❤️",
          scheduledDate: tomorrowStr,
          isPublished: true,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'note-3',
          content: "Hey! You made it through yesterday, and that is something to be proud of. Whatever happens today, take it easy and remember to always leave room for a little sunshine in your soul.\n\nWarm hugs,\nJazzy ❤️",
          scheduledDate: yesterdayStr,
          isPublished: true,
          createdAt: new Date().toISOString(),
        }
      ],
      poems: [
        {
          id: 'romance-1',
          title: 'Pride and Prejudice',
          content: '“In vain have I struggled. It will not do. My feelings will not be repressed. You must allow me to tell you how ardently I admire and love you.”',
          author: 'Jane Austen',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'romance-2',
          title: 'The Notebook',
          content: '“The best love is the kind that awakens the soul and makes us reach for more, that plants a fire in our hearts and brings peace to our minds.”',
          author: 'Nicholas Sparks',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'romance-3',
          title: 'Wuthering Heights',
          content: '“Whatever our souls are made of, his and mine are the same.”',
          author: 'Emily Brontë',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'romance-4',
          title: 'Gone with the Wind',
          content: '“You should be kissed and by someone who knows how.”',
          author: 'Margaret Mitchell',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'romance-5',
          title: 'The Bridges of Madison County',
          content: '“I have loved you all my life; it has just taken me this long to find you.”',
          author: 'Robert James Waller',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'romance-6',
          title: 'Anna Karenina',
          content: '“When you love someone, you love the person as they are, and not as you\'d like them to be.”',
          author: 'Leo Tolstoy',
          createdAt: new Date().toISOString(),
        }
      ],
      jazzyMessages: [
        {
          id: 'msg-1',
          content: "You are capable of doing amazing things, even on the days when it feels like just getting out of bed is a victory. Take a deep breath and take one tiny step forward. You've got this, Sunshine! ❤️",
          createdAt: new Date().toISOString()
        },
        {
          id: 'msg-2',
          content: "Don't compare your chapter one to someone else's chapter twenty. Everyone moves at their own pace, and where you are right now is exactly where you need to be. Be gentle with yourself today.",
          createdAt: new Date().toISOString()
        },
        {
          id: 'msg-3',
          content: "Remember that the clouds always pass, and the sun always returns. If today is a bit gray, hold on, because your sunshine is just behind the horizon. Keep shining your light!",
          createdAt: new Date().toISOString()
        },
        {
          id: 'msg-4',
          content: "A quiet mind is a powerful mind. Take five minutes today to just sit, breathe, and appreciate how far you have come. I am so proud of your progress and who you are becoming.",
          createdAt: new Date().toISOString()
        }
      ],
      tunes: [
        {
          id: 'rain',
          label: 'Rain Shower',
          url: '/sounds/rain.mp3',
          isCustom: false,
          updatedAt: new Date().toISOString()
        },
        {
          id: 'lofi',
          label: 'Deep Lo-Fi',
          url: '/sounds/lofi.mp3',
          isCustom: false,
          updatedAt: new Date().toISOString()
        },
        {
          id: 'forest',
          label: 'Quiet Forest',
          url: '/sounds/forest.mp3',
          isCustom: false,
          updatedAt: new Date().toISOString()
        },
        {
          id: 'waves',
          label: 'Ocean Waves',
          url: '/sounds/waves.mp3',
          isCustom: false,
          updatedAt: new Date().toISOString()
        }
      ],
      aiCache: []
    };
  }
}

// Implementation of IDbCollection wrapping a local JSON memory array
class JsonCollection<T> implements IDbCollection<T> {
  constructor(
    private getArray: () => T[],
    private setArray: (val: T[]) => void,
    private save: () => void
  ) {}

  async find(filter: any = {}): Promise<T[]> {
    return this.getArray().filter(d => matchesFilter(d, filter));
  }

  async findOne(filter: any): Promise<T | null> {
    const doc = this.getArray().find(d => matchesFilter(d, filter));
    return doc || null;
  }

  async insertOne(doc: T): Promise<T> {
    const arr = this.getArray();
    arr.push(doc);
    this.setArray(arr);
    this.save();
    return doc;
  }

  async updateOne(filter: any, update: any): Promise<boolean> {
    const arr = this.getArray();
    const idx = arr.findIndex(d => matchesFilter(d, filter));
    if (idx === -1) return false;

    const $set = update.$set || update;
    arr[idx] = { ...arr[idx], ...$set };
    
    this.setArray(arr);
    this.save();
    return true;
  }

  async deleteOne(filter: any): Promise<boolean> {
    const arr = this.getArray();
    const idx = arr.findIndex(d => matchesFilter(d, filter));
    if (idx === -1) return false;

    arr.splice(idx, 1);
    this.setArray(arr);
    this.save();
    return true;
  }

  async insertMany(docs: T[]): Promise<void> {
    const arr = this.getArray();
    arr.push(...docs);
    this.setArray(arr);
    this.save();
  }

  async countDocuments(filter: any = {}): Promise<number> {
    return this.getArray().filter(d => matchesFilter(d, filter)).length;
  }
}

export class Database {
  private static mongoClient: MongoClient | null = null;
  private static isMongoConnected = false;
  private static localJsonDb: LocalJsonDb | null = null;

  public static users: IDbCollection<User & { passwordHash?: string }>;
  public static tasks: IDbCollection<Task>;
  public static events: IDbCollection<CalendarEvent>;
  public static journal: IDbCollection<JournalEntry>;
  public static focus: IDbCollection<FocusSession>;
  public static jazzyNotes: IDbCollection<JazzyNote>;
  public static poems: IDbCollection<Poem>;
  public static jazzyMessages: IDbCollection<JazzyMessage>;
  public static tunes: IDbCollection<MusicTune>;
  public static aiCache: IDbCollection<{ key: string; value: any; updatedDate: string; }>;

  public static async init(): Promise<void> {
    const mongoUri = process.env.MONGODB_URI;

    if (mongoUri) {
      try {
        console.log('🔌 Connecting to MongoDB cloud database...');
        const client = new MongoClient(mongoUri);
        await client.connect();
        const dbInstance = client.db('sunshine_todo');
        this.mongoClient = client;
        this.isMongoConnected = true;
        console.log('✅ Connected to MongoDB successfully.');

        this.users = new MongoDbCollection<User & { passwordHash?: string }>(() => dbInstance.collection('users'));
        this.tasks = new MongoDbCollection<Task>(() => dbInstance.collection('tasks'));
        this.events = new MongoDbCollection<CalendarEvent>(() => dbInstance.collection('events'));
        this.journal = new MongoDbCollection<JournalEntry>(() => dbInstance.collection('journal'));
        this.focus = new MongoDbCollection<FocusSession>(() => dbInstance.collection('focus'));
        this.jazzyNotes = new MongoDbCollection<JazzyNote>(() => dbInstance.collection('jazzyNotes'));
        this.poems = new MongoDbCollection<Poem>(() => dbInstance.collection('poems'));
        this.jazzyMessages = new MongoDbCollection<JazzyMessage>(() => dbInstance.collection('jazzyMessages'));
        this.tunes = new MongoDbCollection<MusicTune>(() => dbInstance.collection('tunes'));
        this.aiCache = new MongoDbCollection<{ key: string; value: any; updatedDate: string; }>(() => dbInstance.collection('aiCache'));
 
        const userCount = await this.users.countDocuments();
        if (userCount === 0) {
          console.log('❓ MongoDB is empty. Seeding initial data from local DB file...');
          const local = new LocalJsonDb();
          await this.users.insertMany(local.data.users);
          await this.tasks.insertMany(local.data.tasks);
          await this.events.insertMany(local.data.events);
          await this.journal.insertMany(local.data.journal);
          await this.focus.insertMany(local.data.focus);
          await this.jazzyNotes.insertMany(local.data.jazzyNotes);
          await this.poems.insertMany(local.data.poems);
          await this.jazzyMessages.insertMany(local.data.jazzyMessages || []);
          await this.tunes.insertMany(local.data.tunes || []);
          await this.aiCache.insertMany(local.data.aiCache || []);
          console.log('📤 Seeding complete.');
        } else {
          // If MongoDB has users, make sure tunes collection is populated
          const tuneCount = await this.tunes.countDocuments();
          if (tuneCount === 0) {
            console.log('❓ MongoDB tunes collection is empty. Seeding default tunes...');
            const local = new LocalJsonDb();
            await this.tunes.insertMany(local.data.tunes || []);
            console.log('📤 Seeding tunes complete.');
          }
        }
        return;
      } catch (err) {
        console.error('❌ Failed to connect to MongoDB. Falling back to local db.json:', err);
      }
    }

    console.log('ℹ️ Operating in local file mode (db.json).');
    this.localJsonDb = new LocalJsonDb();
    const l = this.localJsonDb;

    this.users = new JsonCollection<User & { passwordHash?: string }>(
      () => l.data.users,
      (val) => { l.data.users = val; },
      () => l.writeLocal()
    );
    this.tasks = new JsonCollection<Task>(
      () => l.data.tasks,
      (val) => { l.data.tasks = val; },
      () => l.writeLocal()
    );
    this.events = new JsonCollection<CalendarEvent>(
      () => l.data.events,
      (val) => { l.data.events = val; },
      () => l.writeLocal()
    );
    this.journal = new JsonCollection<JournalEntry>(
      () => l.data.journal,
      (val) => { l.data.journal = val; },
      () => l.writeLocal()
    );
    this.focus = new JsonCollection<FocusSession>(
      () => l.data.focus,
      (val) => { l.data.focus = val; },
      () => l.writeLocal()
    );
    this.jazzyNotes = new JsonCollection<JazzyNote>(
      () => l.data.jazzyNotes,
      (val) => { l.data.jazzyNotes = val; },
      () => l.writeLocal()
    );
    this.poems = new JsonCollection<Poem>(
      () => l.data.poems,
      (val) => { l.data.poems = val; },
      () => l.writeLocal()
    );
    this.jazzyMessages = new JsonCollection<JazzyMessage>(
      () => l.data.jazzyMessages || [],
      (val) => { l.data.jazzyMessages = val; },
      () => l.writeLocal()
    );
    this.tunes = new JsonCollection<MusicTune>(
      () => l.data.tunes || [],
      (val) => { l.data.tunes = val; },
      () => l.writeLocal()
    );
    this.aiCache = new JsonCollection<{ key: string; value: any; updatedDate: string; }>(
      () => l.data.aiCache || [],
      (val) => { l.data.aiCache = val; },
      () => l.writeLocal()
    );

    // Seed or migrate default tunes to local paths
    const allTunes = await this.tunes.find({});
    if (allTunes.length === 0) {
      console.log('❓ Seeding default tunes to database...');
      const local = new LocalJsonDb();
      await this.tunes.insertMany(local.data.tunes || []);
      console.log('📤 Seeding tunes complete.');
    } else {
      console.log('🔄 Checking tunes for old URL migration...');
      const fallbackMapping: Record<string, string> = {
        rain: '/sounds/rain.mp3',
        lofi: '/sounds/lofi.mp3',
        forest: '/sounds/forest.mp3',
        waves: '/sounds/waves.mp3'
      };
      for (const t of allTunes) {
        // If not custom (standard fallback) OR using old external URLs, migrate it to the new local MP3 path
        if (!t.isCustom || t.url.includes('wikimedia.org') || t.url.includes('soundhelix.com')) {
          await this.tunes.updateOne({ id: t.id }, {
            $set: {
              url: fallbackMapping[t.id] || t.url,
              isCustom: false,
              updatedAt: new Date().toISOString()
            }
          });
        }
      }
      console.log('✅ Tunes migration check complete.');
    }
  }
}
