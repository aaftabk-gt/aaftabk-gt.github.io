import { slugify } from '../core/content.service';

/**
 * Describes the editable content files (src/content/*.json) for the admin editor: what each
 * field is, how to label it, and how to check it. Keep in step with `core/models.ts`.
 */

export type Format = 'month' | 'url' | 'email' | 'timezone' | 'path';

interface Base {
  key: string;
  label: string;
  hint?: string;
}

export interface TextField extends Base {
  kind: 'text' | 'textarea';
  required?: boolean;
  format?: Format;
  /** Saved as "" when empty instead of being left out (the model requires the key). */
  keepEmpty?: boolean;
}

export interface BooleanField extends Base {
  kind: 'boolean';
}

export interface SelectField extends Base {
  kind: 'select';
  options: string[];
}

/** `YYYY-MM`, or `null` meaning "Present" (the current job). */
export interface EndMonthField extends Base {
  kind: 'end-month';
}

/** A list of plain strings: tags (one line each) or paragraphs. */
export interface StringsField extends Base {
  kind: 'strings';
  multiline?: boolean;
  itemLabel?: string;
  /** Left out of the JSON when the list is empty. */
  optional?: boolean;
}

export interface ObjectField extends Base {
  kind: 'object';
  fields: Field[];
  /** Can be removed entirely (the key is left out of the JSON). */
  optional?: boolean;
}

export interface ListField extends Base {
  kind: 'list';
  fields: Field[];
  itemLabel: string;
  /** Which property names each item in the collapsed list. */
  titleKey: string;
}

export type Field =
  | TextField
  | BooleanField
  | SelectField
  | EndMonthField
  | StringsField
  | ObjectField
  | ListField;

export interface ContentFile {
  id: string;
  file: string;
  title: string;
  description: string;
  /** This content also appears in the CV PDF, which the admin can't rebuild. */
  onCv: boolean;
  root: ObjectField | ListField;
}

const text = (key: string, label: string, extra: Partial<TextField> = {}): TextField => ({
  kind: 'text',
  key,
  label,
  ...extra,
});
const textarea = (key: string, label: string, extra: Partial<TextField> = {}): TextField => ({
  kind: 'textarea',
  key,
  label,
  ...extra,
});

export const CONTENT_FILES: ContentFile[] = [
  {
    id: 'site',
    file: 'site.json',
    title: 'Site & contact',
    description: 'Name, headline, contact details, hero numbers, photo and search-engine text.',
    onCv: false,
    root: {
      kind: 'object',
      key: '',
      label: 'Site',
      fields: [
        text('name', 'Full name', { required: true }),
        text('initials', 'Initials', { required: true, hint: 'Shown in the logo, e.g. AK.' }),
        text('jobTitle', 'Job title', { required: true, hint: 'Used by search engines.' }),
        { kind: 'strings', key: 'roles', label: 'Roles', itemLabel: 'role', hint: 'Shown in the hero.' },
        textarea('headline', 'Headline', { required: true }),
        text('location', 'Location', { required: true }),
        text('timezone', 'Time zone', {
          required: true,
          format: 'timezone',
          hint: 'For the local-time clock, e.g. Asia/Riyadh.',
        }),
        text('email', 'Email', { required: true, format: 'email' }),
        text('cvFile', 'CV file', {
          required: true,
          format: 'path',
          hint: 'Built from the CV source with "npm run cv". Change only if the file is renamed.',
        }),
        text('contactForm', 'Contact form endpoint', {
          format: 'url',
          keepEmpty: true,
          hint: 'Your Formspree address (https://formspree.io/f/…). Empty: the form opens the visitor\'s email app.',
        }),
        text('siteUrl', 'Site address', { required: true, format: 'url' }),
        {
          kind: 'object',
          key: 'seo',
          label: 'Search & link previews',
          fields: [
            textarea('description', 'Description', { required: true, hint: 'About 150 characters.' }),
            text('image', 'Preview image', { required: true, format: 'path' }),
          ],
        },
        {
          kind: 'list',
          key: 'impact',
          label: 'Hero numbers',
          itemLabel: 'number',
          titleKey: 'label',
          fields: [
            text('value', 'Number', { required: true, hint: 'e.g. 500+' }),
            text('label', 'Label', { required: true }),
            text('context', 'Context', { required: true, hint: 'Where, e.g. the company.' }),
          ],
        },
        {
          kind: 'object',
          key: 'photo',
          label: 'Photo',
          optional: true,
          fields: [
            text('src', 'Large image (960 px)', { required: true, format: 'path' }),
            text('srcSmall', 'Small image (480 px)', { required: true, format: 'path' }),
            text('square', 'Square image', { required: true, format: 'path' }),
            text('alt', 'Description', { required: true, hint: 'Read out by screen readers.' }),
          ],
        },
        {
          kind: 'list',
          key: 'social',
          label: 'Social links',
          itemLabel: 'link',
          titleKey: 'label',
          fields: [
            { kind: 'select', key: 'network', label: 'Network', options: ['linkedin', 'github', 'email'] },
            text('label', 'Label', { required: true }),
            text('href', 'Link', { required: true, format: 'url' }),
          ],
        },
      ],
    },
  },
  {
    id: 'about',
    file: 'about.json',
    title: 'About',
    description: 'Your summary, the About section text, and the three focus areas.',
    onCv: true,
    root: {
      kind: 'object',
      key: '',
      label: 'About',
      fields: [
        textarea('summary', 'Summary', { required: true, hint: 'Top of the résumé page.' }),
        { kind: 'strings', key: 'paragraphs', label: 'About paragraphs', multiline: true, itemLabel: 'paragraph' },
        {
          kind: 'list',
          key: 'pillars',
          label: 'Focus areas',
          itemLabel: 'focus area',
          titleKey: 'title',
          fields: [
            { kind: 'select', key: 'icon', label: 'Icon', options: ['server', 'shield', 'code'] },
            text('title', 'Title', { required: true }),
            textarea('text', 'Text', { required: true }),
            { kind: 'strings', key: 'tools', label: 'Tools', itemLabel: 'tool' },
          ],
        },
      ],
    },
  },
  {
    id: 'experience',
    file: 'experience.json',
    title: 'Experience',
    description: 'Your jobs, newest first.',
    onCv: true,
    root: {
      kind: 'list',
      key: '',
      label: 'Jobs',
      itemLabel: 'job',
      titleKey: 'company',
      fields: [
        text('role', 'Role', { required: true }),
        text('company', 'Company', { required: true }),
        text('location', 'Location'),
        text('start', 'Start', { required: true, format: 'month' }),
        { kind: 'end-month', key: 'end', label: 'End' },
        { kind: 'strings', key: 'points', label: 'Achievements', multiline: true, itemLabel: 'point' },
      ],
    },
  },
  {
    id: 'projects',
    file: 'projects.json',
    title: 'Projects',
    description: 'Each project gets its own page. Featured projects appear as large cards.',
    onCv: true,
    root: {
      kind: 'list',
      key: '',
      label: 'Projects',
      itemLabel: 'project',
      titleKey: 'title',
      fields: [
        text('title', 'Title', { required: true }),
        text('category', 'Organisation', {
          required: true,
          hint: 'Must match part of a company name in Experience (e.g. FMCO) to link the two, or use Personal.',
        }),
        { kind: 'boolean', key: 'featured', label: 'Featured (large card on the home page)' },
        { kind: 'boolean', key: 'ongoing', label: 'Ongoing' },
        textarea('summary', 'Summary', { required: true }),
        {
          kind: 'object',
          key: 'metric',
          label: 'Headline number',
          optional: true,
          fields: [
            text('value', 'Number', { required: true, hint: 'e.g. 45,000+' }),
            text('label', 'Label', { required: true }),
          ],
        },
        { kind: 'strings', key: 'highlights', label: 'What I did', multiline: true, itemLabel: 'highlight' },
        {
          kind: 'strings',
          key: 'details',
          label: 'Case-study paragraphs',
          optional: true,
          multiline: true,
          itemLabel: 'paragraph',
          hint: 'Shown on the project page: the problem, what you did, the result.',
        },
        { kind: 'strings', key: 'tags', label: 'Tags', itemLabel: 'tag' },
        {
          kind: 'list',
          key: 'links',
          label: 'Links',
          itemLabel: 'link',
          titleKey: 'label',
          fields: [
            text('label', 'Label', { required: true }),
            text('href', 'Link', { required: true, format: 'url' }),
          ],
        },
        text('slug', 'Page address (optional)', {
          hint: 'Leave empty to use the title, e.g. cafm-implementation.',
        }),
      ],
    },
  },
  {
    id: 'skills',
    file: 'skills.json',
    title: 'Skills',
    description: 'The skills groups and their items.',
    onCv: true,
    root: {
      kind: 'object',
      key: '',
      label: 'Skills',
      fields: [
        textarea('intro', 'Introduction', { required: true }),
        {
          kind: 'list',
          key: 'groups',
          label: 'Groups',
          itemLabel: 'group',
          titleKey: 'title',
          fields: [
            text('title', 'Group name', { required: true }),
            {
              kind: 'list',
              key: 'items',
              label: 'Skills',
              itemLabel: 'skill',
              titleKey: 'title',
              fields: [
                text('title', 'Skill', { required: true }),
                text('icon', 'Logo', { format: 'path', hint: 'Optional, e.g. images/skills/python.webp' }),
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'education',
    file: 'education.json',
    title: 'Education',
    description: 'Degrees and qualifications, newest first.',
    onCv: true,
    root: {
      kind: 'list',
      key: '',
      label: 'Education',
      itemLabel: 'qualification',
      titleKey: 'degree',
      fields: [
        text('degree', 'Qualification', { required: true }),
        text('institution', 'Institution', { required: true }),
        text('location', 'Location', { required: true }),
        text('start', 'Start', { format: 'month' }),
        text('end', 'End', { required: true, format: 'month' }),
      ],
    },
  },
  {
    id: 'courses',
    file: 'courses.json',
    title: 'Courses',
    description: 'Courses & certifications.',
    onCv: true,
    root: {
      kind: 'list',
      key: '',
      label: 'Courses',
      itemLabel: 'course',
      titleKey: 'title',
      fields: [text('title', 'Course', { required: true }), text('provider', 'Provider', { hint: 'e.g. Udemy' })],
    },
  },
];

/** A new, empty value for a field (used when adding a list item or optional object). */
export function emptyValue(field: Field): unknown {
  switch (field.kind) {
    case 'text':
    case 'textarea':
      return '';
    case 'boolean':
      return false;
    case 'select':
      return field.options[0];
    case 'end-month':
      return null;
    case 'strings':
    case 'list':
      return [];
    case 'object':
      return Object.fromEntries(
        field.fields.filter(isRequiredShape).map((f) => [f.key, emptyValue(f)]),
      );
  }
}

/** Fields always present in a new object; optional ones are added only once filled in. */
function isRequiredShape(field: Field): boolean {
  switch (field.kind) {
    case 'text':
    case 'textarea':
      return !!field.required;
    case 'boolean':
      return false;
    case 'object':
      return !field.optional;
    default:
      return true;
  }
}

const PATTERNS: Record<Exclude<Format, 'timezone'>, [RegExp, string]> = {
  month: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM, e.g. 2024-05.'],
  url: [/^(https?:\/\/[^\s]+|mailto:[^\s@]+@[^\s@]+)$/, 'Use a full link starting with https://'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Use a valid email address.'],
  path: [/^[\w./-]+$/, 'Use a file path inside public/, e.g. images/photo.webp'],
};

export interface Problem {
  path: string;
  message: string;
}

/** Checks one content file. Returns a list of problems (empty when it can be saved). */
export function validate(file: ContentFile, value: unknown): Problem[] {
  const problems: Problem[] = [];
  check(file.root, value, file.title, problems);
  if (file.id === 'projects' && Array.isArray(value)) {
    const seen = new Map<string, string>();
    for (const p of value as { title?: string; slug?: string }[]) {
      const slug = slugify(p.slug || p.title || '');
      const other = seen.get(slug);
      if (other !== undefined) {
        problems.push({
          path: `Projects › ${p.title}`,
          message: `Has the same page address as "${other}". Change the title or set a page address.`,
        });
      }
      seen.set(slug, p.title ?? '');
    }
  }
  return problems;
}

function check(field: Field, value: unknown, path: string, out: Problem[]): void {
  switch (field.kind) {
    case 'text':
    case 'textarea': {
      const v = typeof value === 'string' ? value.trim() : '';
      if (!v) {
        if (field.required) out.push({ path, message: 'Required.' });
        return;
      }
      if (field.format === 'timezone') {
        try {
          new Intl.DateTimeFormat('en', { timeZone: v });
        } catch {
          out.push({ path, message: 'Unknown time zone. Use a name like Asia/Riyadh.' });
        }
      } else if (field.format) {
        const [re, msg] = PATTERNS[field.format];
        if (!re.test(v)) out.push({ path, message: msg });
      }
      return;
    }
    case 'end-month':
      if (value !== null && !PATTERNS.month[0].test(String(value))) {
        out.push({ path, message: PATTERNS.month[1] });
      }
      return;
    case 'strings':
      (value as string[] | undefined)?.forEach((s, i) => {
        if (!s.trim()) out.push({ path: `${path} › ${field.itemLabel ?? 'item'} ${i + 1}`, message: 'Empty. Fill it in or remove it.' });
      });
      return;
    case 'object': {
      if (value === undefined) return;
      const obj = value as Record<string, unknown>;
      for (const f of field.fields) check(f, obj[f.key], `${path} › ${f.label}`, out);
      return;
    }
    case 'list':
      (value as Record<string, unknown>[] | undefined)?.forEach((item, i) => {
        const name = String(item[field.titleKey] ?? '').trim() || `${field.itemLabel} ${i + 1}`;
        for (const f of field.fields) check(f, item[f.key], `${path} › ${name} › ${f.label}`, out);
      });
      return;
    default:
      return;
  }
}
