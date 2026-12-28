import { routeOf } from '@/lib/link';

export const redirectSystemPath = ({ path }: { path: string }) => routeOf(path);
