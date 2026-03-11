import { RenaissancePainting } from '../../config/config';

const SEARCH_URL = 'https://collectionapi.metmuseum.org/public/collection/v1/search';
const OBJECT_URL = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';

const RENAISSANCE_QUERY = 'q=portrait&departmentId=11&hasImages=true&dateBegin=1400&dateEnd=1600';
const POOL_SIZE = 100;

export async function fetchRandomRenaissancePainting(): Promise<RenaissancePainting> {
  const searchRes = await fetch(`${SEARCH_URL}?${RENAISSANCE_QUERY}`);
  if (!searchRes.ok) throw new Error('Failed to fetch from Met Museum API');

  const searchData = await searchRes.json() as { total: number; objectIDs: number[] };
  if (!searchData.objectIDs?.length) throw new Error('No Renaissance paintings found');

  const pool = searchData.objectIDs.slice(0, POOL_SIZE);
  const randomId = pool[Math.floor(Math.random() * pool.length)];

  const objectRes = await fetch(`${OBJECT_URL}/${randomId}`);
  if (!objectRes.ok) throw new Error('Failed to fetch painting details from Met Museum API');

  const obj = await objectRes.json() as {
    title?: string;
    artistDisplayName?: string;
    objectDate?: string;
    primaryImage?: string;
  };

  return {
    title: obj.title || 'Renaissance Portrait',
    artist: obj.artistDisplayName || 'Unknown Master',
    date: obj.objectDate || 'circa 1500',
    imageUrl: obj.primaryImage || undefined,
  };
}
