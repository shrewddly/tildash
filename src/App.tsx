import { useEffect } from 'react';
import { AppShell } from './components/Layout';
import { navigate, useRoute, type Route } from './lib/router';
import { useStore } from './lib/store';
import { AboutScreen } from './screens/About';
import { AccountScreen } from './screens/Account';
import { LegalScreen } from './screens/Legal';
import { DialogueDetailScreen } from './screens/DialogueDetail';
import { DialoguesScreen } from './screens/Dialogues';
import { DictionaryScreen } from './screens/Dictionary';
import { FlashcardsGame } from './screens/games/FlashcardsGame';
import { PairsGame } from './screens/games/PairsGame';
import { QuizGame } from './screens/games/QuizGame';
import { StarfallGame } from './screens/games/StarfallGame';
import { GamesHub } from './screens/GamesHub';
import { GrammarDetailScreen } from './screens/GrammarDetail';
import { GrammarScreen } from './screens/Grammar';
import { LessonScreen } from './screens/Lesson';
import { ModuleDetailScreen } from './screens/ModuleDetail';
import { ModulesScreen } from './screens/Modules';
import { NotFoundScreen } from './screens/NotFound';
import { Onboarding } from './screens/Onboarding';
import { PathScreen } from './screens/Path';
import { ProfileScreen } from './screens/Profile';
import { ProgressScreen } from './screens/Progress';
import { ReadingDetailScreen } from './screens/ReadingDetail';
import { ReadingScreen } from './screens/Reading';

function routeKey(route: Route): string {
  switch (route.name) {
    case 'module':
      return `module:${route.moduleId}`;
    case 'lesson':
      return `lesson:${route.moduleId}:${route.lessonIndex}`;
    case 'game':
      return `game:${route.gameId}`;
    case 'grammarDetail':
      return `grammar:${route.grammarId}`;
    case 'dialogue':
      return `dialogue:${route.dialogueId}`;
    case 'readingDetail':
      return `reading:${route.readingId}`;
    case 'legal':
      return `legal:${route.docId}`;
    default:
      return route.name;
  }
}

function renderRoute(route: Route) {
  switch (route.name) {
    case 'path':
      return <PathScreen />;
    case 'modules':
      return <ModulesScreen />;
    case 'module':
      return <ModuleDetailScreen moduleId={route.moduleId} />;
    case 'lesson':
      return <LessonScreen mode="lesson" moduleId={route.moduleId} lessonIndex={route.lessonIndex} />;
    case 'review':
      return <LessonScreen mode="review" />;
    case 'games':
      return <GamesHub />;
    case 'game':
      switch (route.gameId) {
        case 'flashcards':
          return <FlashcardsGame />;
        case 'pairs':
          return <PairsGame />;
        case 'quiz':
          return <QuizGame />;
        case 'starfall':
          return <StarfallGame />;
      }
      return <NotFoundScreen />;
    case 'dictionary':
      return <DictionaryScreen />;
    case 'grammar':
      return <GrammarScreen />;
    case 'grammarDetail':
      return <GrammarDetailScreen grammarId={route.grammarId} />;
    case 'dialogues':
      return <DialoguesScreen />;
    case 'dialogue':
      return <DialogueDetailScreen dialogueId={route.dialogueId} />;
    case 'reading':
      return <ReadingScreen />;
    case 'readingDetail':
      return <ReadingDetailScreen readingId={route.readingId} />;
    case 'progress':
      return <ProgressScreen />;
    case 'profile':
      return <ProfileScreen />;
    case 'account':
      return <AccountScreen />;
    case 'legal':
      return <LegalScreen docId={route.docId} />;
    case 'about':
      return <AboutScreen />;
    default:
      return <NotFoundScreen />;
  }
}

const FULLSCREEN_ROUTES: ReadonlySet<Route['name']> = new Set(['lesson', 'review', 'game']);

export function App() {
  const { state } = useStore();
  const route = useRoute();
  const key = routeKey(route);

  useEffect(() => {
    if (!state.onboarded && route.name !== 'onboarding') {
      navigate('/');
    } else if (state.onboarded && route.name === 'onboarding') {
      navigate('/path');
    }
  }, [state.onboarded, route.name]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [key]);

  if (!state.onboarded) {
    return <Onboarding />;
  }

  if (route.name === 'onboarding') {
    return null;
  }

  if (FULLSCREEN_ROUTES.has(route.name)) {
    return <div className="fullscreen-root" key={key}>{renderRoute(route)}</div>;
  }

  return (
    <AppShell>
      <div key={key}>{renderRoute(route)}</div>
    </AppShell>
  );
}
