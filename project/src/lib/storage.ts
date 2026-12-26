import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { storage } from './firebase'

export async function uploadImage(
  file: File,
  path: string
): Promise<string> {
  if (!navigator.onLine) throw new Error('No signal') // Storage would keep retrying for ten minutes
  const storageRef = ref(storage, path)
  await uploadBytes(storageRef, file)
  return getDownloadURL(storageRef)
}

export function inventoryBillPath(itemId: string, fileName: string) {
  return `inventory/${itemId}/bill_${Date.now()}_${fileName}`
}

export function equipmentImagePath(equipmentId: string, fileName: string) {
  return `equipment/${equipmentId}/image_${Date.now()}_${fileName}`
}
