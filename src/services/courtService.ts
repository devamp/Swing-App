import { SwingError } from './errorService';
import { CourtLocation } from '../types';
import { Database } from './firebase';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';

class CourtService {
  async loadCourts(): Promise<CourtLocation[]> {
    try {
      const snapshot = await getDocs(collection(Database, 'Courts'));
      console.log(`Loaded ${snapshot.docs.length} courts`);
      return snapshot.docs.map((court) => ({ ...court.data(), id: court.id }) as CourtLocation);
    } catch (error) {
      console.error('Error loading courts: ', error);
      throw SwingError.parse(error);
    }
  }

  async getCourtById(id: string): Promise<CourtLocation | null> {
    const snapshot = await getDoc(doc(Database, 'Courts', id));
    return snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as CourtLocation) : null;
  }
}

export const courtService = new CourtService();
