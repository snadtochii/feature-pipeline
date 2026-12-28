import { createFileRoute } from '@tanstack/react-router';
import { planted } from '../db/planted';

export const Route = createFileRoute('/planted')({ component: () => planted });
