import AsyncStorage from '@react-native-async-storage/async-storage';
import { PersonaId } from './personaTypes';

const ACTIVE_PERSONA_KEY = '@sajuai_active_persona_v1';

const VALID_IDS: PersonaId[] = ['hyunmuk', 'seonnyeo', 'dongja'];

export function isValidPersonaId(value: unknown): value is PersonaId {
  return typeof value === 'string' && (VALID_IDS as string[]).includes(value);
}

export async function loadActivePersonaId(): Promise<PersonaId> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_PERSONA_KEY);
    if (isValidPersonaId(raw)) return raw;
    return 'hyunmuk';
  } catch {
    return 'hyunmuk';
  }
}

export async function saveActivePersonaId(id: PersonaId): Promise<void> {
  try {
    await AsyncStorage.setItem(ACTIVE_PERSONA_KEY, id);
  } catch {
    // 무시
  }
}
