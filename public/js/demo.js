import {getCurrentUser} from './auth.js';
const disabled = () => { throw new Error('Operação indisponível na demonstração'); };
export const getDocs = async () => ({docs: [], size: 0, empty: true, forEach() {}});
export const getDoc = async () => ({exists: () => false, data: () => ({})});
export const collection = () => ({}), doc = collection, query = collection, orderBy = collection, where = collection;
export const addDoc = disabled, updateDoc = disabled, deleteDoc = disabled, writeBatch = disabled;
export const updatePassword = disabled, reauthenticateWithCredential = disabled;
export const EmailAuthProvider = {credential: disabled};
export function onAuthStateChanged(_, cb) { getCurrentUser().then(cb); return () => {}; }
