import {
  collection,
  DocumentData,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "../webservice/firebase";
import { Ivideos } from "../constants/documents";

function toClip(id: string, data: DocumentData): Ivideos {
  return {
    id,
    title: typeof data.title === "string" && data.title.trim() ? data.title : "Clip sin título",
    tag: Array.isArray(data.tag) ? data.tag.filter((tag): tag is string => typeof tag === "string" && !!tag.trim()) : [],
    embed: typeof data.embed === "string" ? data.embed : "",
    videoUrl: typeof data.videoUrl === "string" ? data.videoUrl : "",
    thumbnailUrl: typeof data.thumbnailUrl === "string" ? data.thumbnailUrl : "",
    createdAt: typeof data.createdAt === "string" ? data.createdAt : "",
  };
}

export async function getClipById(id: string): Promise<Ivideos | null> {
  if (!id || id.includes("/") || id === "." || id === "..") return null;
  const snapshot = await getDoc(doc(db, "Clips", id));
  return snapshot.exists() ? toClip(snapshot.id, snapshot.data()) : null;
}

export const getClips = async (): Promise<Ivideos[]> => {
  const snapshot = await getDocs(collection(db, "Clips"));
  return snapshot.docs.map((clip) => toClip(clip.id, clip.data()));
};
export const getClipsByTitle = async (term: string) => {
  try {
    const clipsRef = collection(db, "Clips");
    const q = query(clipsRef, where("title", "==", term));

    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((clip) => toClip(clip.id, clip.data()));
  } catch (error) {
    console.error("Error fetching documents: ", error);
    return [];
  }
};
