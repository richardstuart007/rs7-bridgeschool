# Bridge School question sets: file structure

For developers of apps that read the question sets exported by rs7-bridgeschool.

The files are plain JSON, format version 3. They are published by hand, and an app only ever reads
the published copy. Nothing is read from a database.

## Where the files are

Base address:

https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets

Start with the list file, which names every set:

https://pub-13d8924a0e08436b9490bcbee03bb453.r2.dev/quizsets/rs7-bridgeschool-sets.json

Then read each set from the base address plus its `exp_filename`. Don't hardcode the set file names:
sets can be added or removed. The base address may change to a custom domain, so keep it in one
constant.

## The list file

```json
{
  "texp_set": [
    {
      "exp_version": 3,
      "exp_title": "International",
      "sb_level": ["Intermediate", "Advanced"],
      "exp_exported_at": "2026-12-18T22:49:11.243Z",
      "exp_filename": "rs7-bridgeschool-international.json"
    }
  ]
}
```

| Field | Type | Meaning |
|---|---|---|
| `exp_version` | number | File format version. See [Versions](#versions) |
| `exp_title` | string | The set's name, and its stable key: use it to recognise a set you already have |
| `sb_level` | string[] | The levels in the set, easiest first |
| `exp_exported_at` | string | When it was exported (ISO 8601, UTC). Later than your copy means there is an update |
| `exp_filename` | string | The set's file name |

## A set file

```json
{
  "texp_set": { },
  "tsb_subject": [ ],
  "trf_reference": [ ],
  "tqq_questions": [ ]
}
```

`texp_set` is a single object here, with the same fields as in the list file except `exp_filename`.
The other three are arrays.

### How they link

- A **subject** is a lesson or topic.
- A subject has one or more **references**: the videos and documents to study.
- A subject has many **questions**. Each question links to one reference.

| From | To |
|---|---|
| `trf_reference.rf_sbid` | `tsb_subject.sb_sbid` |
| `tqq_questions.qq_sbid` | `tsb_subject.sb_sbid` |
| `tqq_questions.qq_rfid` | `trf_reference.rf_rfid`, or `0` for no reference |

### `tsb_subject`

In display order: by level, then by `sb_subject`.

| Field | Type | Meaning | Example |
|---|---|---|---|
| `sb_sbid` | number | Subject id | `78` |
| `sb_owner` | string | Who owns the subject | `"NZBridge"` |
| `sb_subject` | string | Short code | `"NZBBEG01"` |
| `sb_title` | string | Title to show | `"NZB Beginners Lesson 01"` |
| `sb_level` | string | `Beginner`, `Improver`, `Intermediate` or `Advanced` | `"Beginner"` |

### `trf_reference`

In display order: by subject, in the order above, then by reference code.

| Field | Type | Meaning | Example |
|---|---|---|---|
| `rf_rfid` | number | Reference id | `121` |
| `rf_sbid` | number | The subject it belongs to | `78` |
| `rf_desc` | string | Title to show | `"BEG 01 Introduction Questions"` |
| `rf_type` | string | `youtube`, `pdf` or `webdoc`. See below | `"pdf"` |
| `rf_pubtype` | string | `Learn` or `Solution`. See below | `"Solution"` |
| `rf_link` | string | Address of the video or document | `"https://..."` |
| `wh_title` | string or null | The author's name | `"NZ Bridge"` |

**`rf_type` says how to open it.** `youtube` means a video, not necessarily one on YouTube: many are
`.mp4` files. Check `rf_link` before choosing a player. `pdf` and `webdoc` are documents.

**`rf_pubtype` says when the student should open it:**

- `Learn` teaches the topic: show it **before** the quiz.
- `Solution` contains the answers: show it **after** the quiz.

It does not say whether the reference has questions.

### `tqq_questions`

Sorted by `qq_sbid`, then `qq_seq`.

| Field | Type | Meaning |
|---|---|---|
| `qq_qqid` | number | Question id |
| `qq_sbid` | number | The subject it belongs to |
| `qq_rfid` | number | The reference it belongs to, or `0` for none |
| `qq_seq` | number | Order within the subject. There can be gaps |
| `qq_detail` | string | The question |
| `qq_ans` | string[] or null | The answers. **The first one is the correct one** |
| `qq_rounds` | string[][] or null | The bidding, or null if there is none |
| `qq_north`, `qq_east`, `qq_south`, `qq_west` | string[] or null | Each hand, or null if not given |
| `qq_help` | string or null | Help text. Can contain line breaks. Null or empty means no help |

**Answers:** `qq_ans[0]` is always the correct answer, so shuffle the answers before showing them.

**Bidding:** each row of `qq_rounds` is one round of four calls, always in the order North, East,
South, West.

| Value | Meaning |
|---|---|
| `1C` to `7S` | A suit bid: level, then `C`, `D`, `H` or `S` |
| `1NT` to `7NT` | A no-trump bid |
| `PASS`, `X`, `XX` | Pass, double, redouble |
| `?` | The call the question is asking about |
| `N` or `n` | Nothing here: leave it blank |

**Hands:** four strings, in the order spades, hearts, diamonds, clubs. `T` is the ten. `n` or `N`
means no cards to show in that suit. If all four are `n`, the hand isn't given, so don't show it.

Example: `["AQ72", "K6", "AJ62", "752"]` is ♠AQ72 ♥K6 ♦AJ62 ♣752.

## Building the quizzes

- If a subject's questions link to references, make one quiz for **each reference that has
  questions**, in `trf_reference` order.
- If they don't (`qq_rfid` is `0`), make one quiz for the whole subject.
- A reference with no questions is study material, not a quiz. Don't make an empty quiz from it.

## Presenting a subject

Show each subject as one lesson, with its documents around the quiz:

1. The `Learn` references
2. The quiz
3. The `Solution` references, ideally only once the quiz is finished

| Example | `rf_pubtype` | Questions | What the student does |
|---|---|---|---|
| Bergen Raises video | `Learn` | Yes | Watch it, then do its quiz |
| NZB Beginners 01, Notes | `Learn` | No | Read it. The lesson's quiz is on the other document |
| NZB Beginners 01, Quiz & Answers | `Solution` | Yes | Do the quiz, then check the answers |

The two NZB documents belong to the same subject, so they appear in the same lesson even though only
one has questions.

## The data is not checked

Mistakes are exported as they are, so that they are seen and fixed. An app must not crash on:

- `wh_title` null: show no author
- `qq_ans` null or empty: skip the question
- `qq_ans` with the same answer twice
- a `qq_rfid` that isn't in `trf_reference`, or that belongs to another subject: the question still
  belongs to its subject through `qq_sbid`
- a subject with both linked and unlinked questions
- a set with no subjects or questions
- an unexpected value in the bidding or a hand

## Versions

`exp_version` is 3. It stays the same when fields are only added, so ignore fields you don't know.

| Date | Version | Change |
|---|---|---|
| 2026-12-19 | 3 | `trf_reference` gains `rf_type`, `rf_pubtype`, `rf_link` and `wh_title` |
| 2026-12-19 | 3 | `trf_reference` includes references with no questions |
| 2026-12-19 | 3 | Mistakes in the data no longer stop the export |
| 2026-12-18 | 3 | One file per set, plus the list file |
