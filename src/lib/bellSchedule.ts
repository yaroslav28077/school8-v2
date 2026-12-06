export interface BellLesson {
  number: number;
  label: string;
  start: string;
  end: string;
}

export interface BellScheduleConfig {
  timezone: string;
  workdays: number[];
  lessons: BellLesson[];
}

export interface BellStatus {
  isActiveLesson: boolean;
  isBreak: boolean;
  currentLessonNumber: number | null;
  progressPercent: number;
  headline: string;
  subtitle: string;
  pillText: string;
  badgeText: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getKyivTimeParts(now: Date, timeZone: string): { weekday: number; minutes: number } {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekdayMap: Record<string, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };

  let weekday = 1;
  let hour = 0;
  let minute = 0;

  for (const part of parts) {
    if (part.type === 'weekday' && part.value in weekdayMap) {
      weekday = weekdayMap[part.value];
    } else if (part.type === 'hour') {
      hour = Number(part.value) % 24;
    } else if (part.type === 'minute') {
      minute = Number(part.value);
    }
  }

  return { weekday, minutes: hour * 60 + minute };
}

export function computeBellStatus(config: BellScheduleConfig, now = new Date()): BellStatus {
  const { weekday, minutes } = getKyivTimeParts(now, config.timezone || 'Europe/Kyiv');
  const lessons = config.lessons;

  if (!config.workdays.includes(weekday) || lessons.length === 0) {
    return {
      isActiveLesson: false,
      isBreak: false,
      currentLessonNumber: null,
      progressPercent: 0,
      headline: 'Сьогодні вихідний день',
      subtitle: 'Натисніть для перегляду розкладу дзвінків',
      pillText: 'Вихідний · 08:30–14:50',
      badgeText: 'Вихідний',
    };
  }

  const firstStart = toMinutes(lessons[0].start);
  const lastEnd = toMinutes(lessons[lessons.length - 1].end);

  if (minutes < firstStart) {
    const minsLeft = firstStart - minutes;
    return {
      isActiveLesson: false,
      isBreak: false,
      currentLessonNumber: null,
      progressPercent: 0,
      headline: `Перший урок о ${lessons[0].start}`,
      subtitle: `До початку ${minsLeft} хв — натисніть для розкладу`,
      pillText: `1 урок о ${lessons[0].start}`,
      badgeText: 'До початку',
    };
  }

  if (minutes >= lastEnd) {
    return {
      isActiveLesson: false,
      isBreak: false,
      currentLessonNumber: null,
      progressPercent: 100,
      headline: 'Уроки на сьогодні завершено',
      subtitle: 'Натисніть для перегляду розкладу дзвінків',
      pillText: 'Уроки завершено',
      badgeText: 'Завершено',
    };
  }

  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i];
    const start = toMinutes(lesson.start);
    const end = toMinutes(lesson.end);

    if (minutes >= start && minutes < end) {
      const total = end - start;
      const elapsed = minutes - start;
      const left = end - minutes;
      const pct = Math.min(100, Math.max(4, Math.round((elapsed / total) * 100)));
      return {
        isActiveLesson: true,
        isBreak: false,
        currentLessonNumber: lesson.number,
        progressPercent: pct,
        headline: `Зараз: ${lesson.number}-й урок (${lesson.start}–${lesson.end})`,
        subtitle: `До перерви ${left} хв — натисніть для розкладу`,
        pillText: `${lesson.number}-й урок · ${lesson.start}–${lesson.end}`,
        badgeText: `${lesson.number}-й урок`,
      };
    }

    const next = lessons[i + 1];
    if (next) {
      const nextStart = toMinutes(next.start);
      if (minutes >= end && minutes < nextStart) {
        const left = nextStart - minutes;
        const pct = Math.min(100, Math.max(4, Math.round(((minutes - end) / (nextStart - end)) * 100)));
        return {
          isActiveLesson: false,
          isBreak: true,
          currentLessonNumber: null,
          progressPercent: pct,
          headline: `Перерва перед ${next.number}-м уроком`,
          subtitle: `До дзвінка ${left} хв (${next.start}) — натисніть для розкладу`,
          pillText: `Перерва · ${next.number} урок о ${next.start}`,
          badgeText: 'Перерва',
        };
      }
    }
  }

  return {
    isActiveLesson: false,
    isBreak: false,
    currentLessonNumber: null,
    progressPercent: 0,
    headline: 'Розклад дзвінків',
    subtitle: 'Натисніть для перегляду розкладу',
    pillText: 'Розклад дзвінків',
    badgeText: 'Графік',
  };
}
