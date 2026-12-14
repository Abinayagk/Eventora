import { initializeApp, deleteApp, type FirebaseApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  type Auth,
} from "firebase/auth";
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  getFirestore,
  type Firestore,
} from "firebase/firestore";

const projectId = "demo-eventora-test";
const authEmulatorUrl = "http://127.0.0.1:9099";
const firestoreEmulatorHost = "127.0.0.1";
const firestoreEmulatorPort = 8081;

export type FirebaseEmulator = {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
};

export async function connectToFirebaseEmulators(): Promise<FirebaseEmulator> {
  const app = initializeApp(
    {
      apiKey: "demo-api-key",
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: `${projectId}.appspot.com`,
      messagingSenderId: "000000000000",
      appId: "1:000000000000:web:demo",
    },
    `playwright-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  const auth = getAuth(app);
  const db = getFirestore(app);

  connectAuthEmulator(auth, authEmulatorUrl, { disableWarnings: true });
  connectFirestoreEmulator(db, firestoreEmulatorHost, firestoreEmulatorPort);

  return { app, auth, db };
}

export async function resetFirebaseEmulators(): Promise<void> {
  const authResponse = await fetch(
    `${authEmulatorUrl}/emulator/v1/projects/${projectId}/accounts`,
    { method: "DELETE" }
  );
  if (!authResponse.ok) {
    throw new Error(`Could not reset Auth emulator (${authResponse.status}).`);
  }

  const firestoreResponse = await fetch(
    `http://${firestoreEmulatorHost}:${firestoreEmulatorPort}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: "DELETE" }
  );
  if (!firestoreResponse.ok) {
    throw new Error(
      `Could not reset Firestore emulator (${firestoreResponse.status}).`
    );
  }
}

export async function createEmulatorUser(
  auth: Auth,
  email: string,
  password: string
): Promise<void> {
  await createUserWithEmailAndPassword(auth, email, password);
}

export async function seedTestEvents(db: Firestore): Promise<string[]> {
  const events = [
    {
      name: "Playwright Art Expo",
      type: "Art & Craft Expo",
      location: "Test Hall",
      date: "2099-06-15",
      seats: 40,
      bookedSeats: 0,
      price: 500,
      offerPrice: 350,
      eventType: "Offer",
      description: "An isolated event for automated tests.",
      youtubeLink: "",
      imageUrl: "https://example.test/event-image.png",
    },
    {
      name: "Playwright Free Concert",
      type: "Live Concert",
      location: "Test Arena",
      date: "2099-07-20",
      seats: 25,
      bookedSeats: 0,
      price: 0,
      offerPrice: 0,
      eventType: "Free",
      description: "An isolated free event for automated tests.",
      youtubeLink: "",
      imageUrl: "https://example.test/free-event-image.png",
    },
    {
      name: "Playwright Past Event",
      type: "Seminar",
      location: "Test Hall",
      date: "2000-01-01",
      seats: 10,
      bookedSeats: 0,
      price: 0,
      offerPrice: 0,
      eventType: "Free",
      description: "A past event that should not appear.",
      youtubeLink: "",
      imageUrl: "https://example.test/past-event-image.png",
    },
    {
      name: "Playwright Deleted Event",
      type: "Webinar",
      location: "Test Hall",
      date: "2099-08-01",
      seats: 10,
      bookedSeats: 0,
      price: 0,
      offerPrice: 0,
      eventType: "Free",
      description: "A deleted event that should not appear.",
      youtubeLink: "",
      imageUrl: "https://example.test/deleted-event-image.png",
      deleted: true,
    },
  ];

  const ids: string[] = [];
  for (const event of events) {
    const snapshot = await addDoc(collection(db, "events"), event);
    ids.push(snapshot.id);
  }
  return ids;
}

export async function closeFirebaseEmulatorApp(
  app: FirebaseApp
): Promise<void> {
  await deleteApp(app);
}
