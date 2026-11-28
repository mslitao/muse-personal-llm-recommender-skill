# Example personas

These are EXAMPLES only — invented people showing how different users
might seed the same system. No real person's data. The default profile
is neutral: it assumes no gender, no age, no parenthood, no life stage.
Family lenses, age-fit, and local context are optional modules, off by
default, enabled only if the user turns them on.

## 1. Maya, 28, woman, product designer

- Interests: design trends (0.65), short video creation (0.55),
  indie music (0.5), running (0.4).
- Formats: video first. 20 minutes a day, mornings.
- Modules: none. Preset starting point: `video-creator`.

## 2. David, 45, man, engineer

- Interests: machine learning papers (0.65), systems design (0.6),
  world news (0.5), cooking (0.35).
- Formats: articles first, videos on weekends. 20 minutes a day.
- Modules: none. Preset starting point: `news-reader`.

## 3. Priya, 36, parent of two

- Interests: kids' activities (0.6, family lens), school and
  learning (0.55, family lens), family outings (0.5), parenting
  ideas (0.45).
- Formats: mixed. 15 minutes a day.
- Modules: family lenses + age-fit + local ON (opted in at setup).
  Preset starting point: `parent`.

## 4. Alex, 21, student

- Interests: study techniques (0.65), research papers (0.6),
  free courses and tools (0.5), campus and career (0.4).
- Formats: mixed. 30 minutes a day.
- Modules: none. Preset starting point: `student`.

## 5. Sam, 52, fitness enthusiast

- Interests: training plans (0.65), nutrition (0.55), running (0.5),
  local sport and classes (0.45).
- Formats: mixed. 15 minutes a day.
- Modules: local ON (opted in at setup).
  Preset starting point: `fitness`.

Each persona's full seed lives in `presets/` (one JSON per preset).
A real user starts from the wizard or `--skip` defaults, not from a persona.
