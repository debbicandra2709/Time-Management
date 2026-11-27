import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AnalyticsView } from './components/AnalyticsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TasksView } from './components/TasksView';
import { getTodayDateString } from './lib/coveyAnalytics';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isSuperAdminEmail,
  OperationType,
  sha256Hex,
} from './lib/firebase';
import {
  AllowedUser,
  AuthStatus,
  BLUEPRINT_LIMITS,
  NavTab,
  QuadrantId,
  TaskItem,
  ThemeMode,
} from './types';

function MainApp() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('tasks');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [guestTasks, setGuestTasks] = useState<TaskItem[]>([]);
  const [allowedUsers, setAllowedUsers] = useState<AllowedUser[]>([]);

  const isGuest = authStatus === 'guest';
  const isSuperAdmin =
    authStatus === 'authenticated' && isSuperAdminEmail(firebaseUser?.email);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Listen to Firebase Auth state and enforce Super Admin / allowedUsers gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setTasks([]);
        setAllowedUsers([]);
        setAuthStatus((prev) => (prev === 'guest' ? 'guest' : 'unauthenticated'));
        return;
      }

      if (!user.email || !user.emailVerified) {
        setAuthError('Email Google Anda belum terverifikasi.');
        await signOut(auth);
        setFirebaseUser(null);
        setAuthStatus('unauthenticated');
        return;
      }

      if (isSuperAdminEmail(user.email)) {
        setFirebaseUser(user);
        setUnauthorizedEmail(null);
        setAuthError(null);
        setAuthStatus('authenticated');
        return;
      }

      try {
        const emailHash = await sha256Hex(user.email);
        const allowedPath = `allowedUsers/${emailHash}`;
        let isAllowed = false;
        try {
          const snap = await getDoc(doc(db, 'allowedUsers', emailHash));
          isAllowed = snap.exists();
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, allowedPath);
        }

        if (isAllowed) {
          setFirebaseUser(user);
          setUnauthorizedEmail(null);
          setAuthError(null);
          setAuthStatus('authenticated');
        } else {
          setUnauthorizedEmail(user.email.toLowerCase());
          await signOut(auth);
          setFirebaseUser(null);
          setAuthStatus('unauthorized');
        }
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Gagal memverifikasi izin akses akun.',
        );
        await signOut(auth);
        setFirebaseUser(null);
        setAuthStatus('unauthenticated');
      }
    });

    return () => unsubscribe();
  }, []);

  // Firestore listeners when authenticated (non-guest)
  useEffect(() => {
    if (authStatus !== 'authenticated' || !firebaseUser) {
      return;
    }

    const tasksQuery = query(
      collection(db, 'tasks'),
      where('userId', '==', firebaseUser.uid),
    );
    const unsubTasks = onSnapshot(
      tasksQuery,
      (snapshot) => {
        const items: TaskItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            userId: String(d.userId ?? ''),
            title: String(d.title ?? ''),
            date: String(d.date ?? ''),
            startTime: String(d.startTime ?? ''),
            endTime: String(d.endTime ?? ''),
            durationMinutes: Number(d.durationMinutes ?? 0),
            quadrant: (d.quadrant as QuadrantId) ?? 'Q2',
            notes: String(d.notes ?? ''),
            completed: Boolean(d.completed),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        });
        setTasks(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tasks');
      },
    );

    const settingsRef = doc(db, 'userSettings', firebaseUser.uid);
    const unsubSettings = onSnapshot(
      settingsRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.theme === 'dark' || data.theme === 'light') {
            setTheme(data.theme);
          }
        }
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.GET,
          `userSettings/${firebaseUser.uid}`,
        );
      },
    );

    let unsubAllowed: (() => void) | undefined;
    if (isSuperAdminEmail(firebaseUser.email)) {
      unsubAllowed = onSnapshot(
        collection(db, 'allowedUsers'),
        (snapshot) => {
          const users: AllowedUser[] = snapshot.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                email: String(d.email ?? ''),
                displayName: String(d.displayName ?? ''),
                addedBy: String(d.addedBy ?? ''),
                createdAt: d.createdAt,
                updatedAt: d.updatedAt,
              };
            })
            .sort((a, b) => a.email.localeCompare(b.email));
          setAllowedUsers(users);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'allowedUsers');
        },
      );
    }

    return () => {
      unsubTasks();
      unsubSettings();
      if (unsubAllowed) unsubAllowed();
    };
  }, [authStatus, firebaseUser]);

  const handleGoogleLogin = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setUnauthorizedEmail(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Proses masuk dengan Google gagal.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleGuestLogin = useCallback(() => {
    setUnauthorizedEmail(null);
    setAuthError(null);
    setGuestTasks([]);
    setActiveTab('tasks');
    setAuthStatus('guest');
  }, []);

  const handleSignOut = useCallback(async () => {
    setMobileMenuOpen(false);
    if (isGuest) {
      setGuestTasks([]);
      setTheme('light');
      setAuthStatus('unauthenticated');
      return;
    }
    await signOut(auth);
    setTasks([]);
    setAllowedUsers([]);
    setTheme('light');
    setAuthStatus('unauthenticated');
  }, [isGuest]);

  const handleCreateTask = useCallback(
    async (input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      durationMinutes: number;
      quadrant: QuadrantId;
      notes: string;
    }) => {
      const safeTitle = input.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
      const safeNotes = input.notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX);

      if (isGuest) {
        const guestItem: TaskItem = {
          id: crypto.randomUUID().replace(/-/g, ''),
          userId: 'guest',
          title: safeTitle,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          durationMinutes: input.durationMinutes,
          quadrant: input.quadrant,
          notes: safeNotes,
          completed: false,
        };
        setGuestTasks((prev) => [...prev, guestItem]);
        return;
      }

      if (!firebaseUser) return;

      const taskId = crypto.randomUUID().replace(/-/g, '');
      const taskPath = `tasks/${taskId}`;
      try {
        await setDoc(doc(db, 'tasks', taskId), {
          userId: firebaseUser.uid,
          title: safeTitle,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          durationMinutes: Math.trunc(input.durationMinutes),
          quadrant: input.quadrant,
          notes: safeNotes,
          completed: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, taskPath);
      }
    },
    [firebaseUser, isGuest],
  );

  const handleUpdateTask = useCallback(
    async (
      taskId: string,
      input: {
        title: string;
        date: string;
        startTime: string;
        endTime: string;
        durationMinutes: number;
        quadrant: QuadrantId;
        notes: string;
        completed: boolean;
      },
    ) => {
      const safeTitle = input.title.trim().slice(0, BLUEPRINT_LIMITS.TITLE_MAX);
      const safeNotes = input.notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX);

      if (isGuest) {
        setGuestTasks((prev) =>
          prev.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  title: safeTitle,
                  date: input.date,
                  startTime: input.startTime,
                  endTime: input.endTime,
                  durationMinutes: input.durationMinutes,
                  quadrant: input.quadrant,
                  notes: safeNotes,
                  completed: input.completed,
                }
              : item,
          ),
        );
        return;
      }

      if (!firebaseUser) return;
      const taskPath = `tasks/${taskId}`;
      try {
        await updateDoc(doc(db, 'tasks', taskId), {
          title: safeTitle,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          durationMinutes: Math.trunc(input.durationMinutes),
          quadrant: input.quadrant,
          notes: safeNotes,
          completed: input.completed,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, taskPath);
      }
    },
    [firebaseUser, isGuest],
  );

  const handleToggleComplete = useCallback(
    async (task: TaskItem) => {
      if (isGuest) {
        setGuestTasks((prev) =>
          prev.map((item) =>
            item.id === task.id
              ? { ...item, completed: !item.completed }
              : item,
          ),
        );
        return;
      }

      if (!firebaseUser) return;
      const taskPath = `tasks/${task.id}`;
      try {
        await updateDoc(doc(db, 'tasks', task.id), {
          completed: !task.completed,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, taskPath);
      }
    },
    [firebaseUser, isGuest],
  );

  const handleDeleteTask = useCallback(
    async (taskId: string) => {
      if (isGuest) {
        setGuestTasks((prev) => prev.filter((item) => item.id !== taskId));
        return;
      }

      if (!firebaseUser) return;
      const taskPath = `tasks/${taskId}`;
      try {
        await deleteDoc(doc(db, 'tasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, taskPath);
      }
    },
    [firebaseUser, isGuest],
  );

  const handleChangeTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      setTheme(nextTheme);
      if (isGuest || !firebaseUser) return;

      const settingsPath = `userSettings/${firebaseUser.uid}`;
      const ref = doc(db, 'userSettings', firebaseUser.uid);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            theme: nextTheme,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            userId: firebaseUser.uid,
            theme: nextTheme,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, settingsPath);
      }
    },
    [firebaseUser, isGuest],
  );

  const handleAddAllowedUser = useCallback(
    async (email: string, displayName: string) => {
      if (!firebaseUser || !isSuperAdminEmail(firebaseUser.email)) return;
      const normalizedEmail = email
        .trim()
        .toLowerCase()
        .slice(0, BLUEPRINT_LIMITS.EMAIL_MAX);
      const safeName = displayName
        .trim()
        .slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);

      const allowedId = await sha256Hex(normalizedEmail);
      const path = `allowedUsers/${allowedId}`;
      try {
        await setDoc(doc(db, 'allowedUsers', allowedId), {
          email: normalizedEmail,
          displayName: safeName,
          addedBy: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [firebaseUser],
  );

  const handleRemoveAllowedUser = useCallback(
    async (allowedId: string) => {
      if (!firebaseUser || !isSuperAdminEmail(firebaseUser.email)) return;
      const path = `allowedUsers/${allowedId}`;
      try {
        await deleteDoc(doc(db, 'allowedUsers', allowedId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [firebaseUser],
  );

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 text-sm">
        Memuat sesi aplikasi...
      </div>
    );
  }

  if (
    authStatus === 'unauthenticated' ||
    authStatus === 'unauthorized'
  ) {
    return (
      <LoginScreen
        onGoogleLogin={() => void handleGoogleLogin()}
        onGuestLogin={handleGuestLogin}
        isSigningIn={isSigningIn}
        unauthorizedEmail={unauthorizedEmail}
        authError={authError}
        onClearUnauthorized={() => setUnauthorizedEmail(null)}
      />
    );
  }

  const activeTasks = isGuest ? guestTasks : tasks;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userEmail={firebaseUser?.email ?? null}
        userName={firebaseUser?.displayName ?? null}
        isGuest={isGuest}
        isSuperAdmin={isSuperAdmin}
        onSignOut={() => void handleSignOut()}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={setMobileMenuOpen}
      />

      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto">
          {activeTab === 'tasks' && (
            <TasksView
              tasks={activeTasks}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onCreateTask={handleCreateTask}
              onUpdateTask={handleUpdateTask}
              onToggleComplete={handleToggleComplete}
              onDeleteTask={handleDeleteTask}
              isGuest={isGuest}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              tasks={activeTasks}
              referenceDate={selectedDate}
              theme={theme}
              onNavigateToTasks={() => setActiveTab('tasks')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              theme={theme}
              onChangeTheme={handleChangeTheme}
              isGuest={isGuest}
              isSuperAdmin={isSuperAdmin}
              userEmail={firebaseUser?.email ?? null}
              allowedUsers={allowedUsers}
              onAddAllowedUser={handleAddAllowedUser}
              onRemoveAllowedUser={handleRemoveAllowedUser}
            />
          )}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
