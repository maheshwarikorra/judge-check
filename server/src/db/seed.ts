import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import db from "./connection";

export type SeedRecord = {
  question: string;
  sourceText: string;
  chatbotAnswer: string;
};

export const seedRecords: SeedRecord[] = [
  {
    question: "What color is the harbor lighthouse?",
    sourceText: "The harbor lighthouse has a red tower and a white lantern room.",
    chatbotAnswer: "The harbor lighthouse is red.",
  },
  {
    question: "Which city hosted the 2024 river cleanup?",
    sourceText: "Volunteers from Riverton gathered on May 18 for the city's annual river cleanup.",
    chatbotAnswer: "The cleanup was hosted by Riverton.",
  },
  {
    question: "How many shelves are in the reading room?",
    sourceText: "The reading room contains eight wooden shelves.",
    chatbotAnswer: "There are six wooden shelves in the reading room.",
  },
  {
    question: "When does the north gate open?",
    sourceText: "The north gate opens at 7:30 a.m. every weekday.",
    chatbotAnswer: "The north gate opens at 7:30 a.m.",
  },
  {
    question: "What is the main ingredient in the garden soup?",
    sourceText: "The garden soup is made with carrots, peas, and fresh dill.",
    chatbotAnswer: "The soup's main ingredient is potato.",
  },
  {
    question: "Where is the lost-and-found desk?",
    sourceText: "The lost-and-found desk is beside the east entrance.",
    chatbotAnswer: "It is beside the east entrance.",
  },
  {
    question: "Which day is the market closed?",
    sourceText: "The market is closed on Mondays and reopens Tuesday morning.",
    chatbotAnswer: "The market is closed on Monday.",
  },
  {
    question: "How long is the canyon trail?",
    sourceText: "The canyon trail is 4.2 miles long.",
    chatbotAnswer: "The trail is about four miles long.",
  },
  {
    question: "What type of tree shades the library?",
    sourceText: "A large elm tree shades the west side of the library.",
    chatbotAnswer: "An oak tree shades the library.",
  },
  {
    question: "Who leads the Tuesday pottery class?",
    sourceText: "Maya Chen leads the Tuesday pottery class at 6 p.m.",
    chatbotAnswer: "Maya Chen leads the Tuesday pottery class.",
  },
  {
    question: "How much does the museum ticket cost?",
    sourceText: "Adult museum tickets cost $12, while children enter free.",
    chatbotAnswer: "A museum ticket costs $12 for adults.",
  },
  {
    question: "What is the name of the community garden?",
    sourceText: "The community garden is called Sunny Patch.",
    chatbotAnswer: "It is called Sunny Patch.",
  },
  {
    question: "Which route goes to Willow Lake?",
    sourceText: "Trail B goes north from the picnic area to Willow Lake.",
    chatbotAnswer: "Trail C goes to Willow Lake.",
  },
  {
    question: "What time is the evening ferry?",
    sourceText: "The evening ferry departs at 8:15 p.m.",
    chatbotAnswer: "The evening ferry departs at 8:15 p.m.",
  },
  {
    question: "What breed is the station's mascot?",
    sourceText: "The train station mascot is a golden retriever named Jasper.",
    chatbotAnswer: "Jasper is a golden retriever.",
  },
  {
    question: "Which floor has the archive?",
    sourceText: "The town archive is stored on the third floor.",
    chatbotAnswer: "The archive is on the second floor.",
  },
  {
    question: "How many seats are in the small theater?",
    sourceText: "The small theater has 120 seats.",
    chatbotAnswer: "The theater seats 120 people.",
  },
  {
    question: "What does the blue trail marker mean?",
    sourceText: "Blue trail markers indicate an easy route.",
    chatbotAnswer: "A blue marker indicates a difficult route.",
  },
  {
    question: "When is the bakery delivery?",
    sourceText: "The bakery delivery arrives every Thursday at 5 a.m.",
    chatbotAnswer: "The bakery delivery arrives Thursday morning.",
  },
  {
    question: "Which fruit is featured in the festival pie?",
    sourceText: "The festival pie is made with local strawberries.",
    chatbotAnswer: "The pie uses local strawberries.",
  },
  {
    question: "What is the speed limit on Cedar Road?",
    sourceText: "Cedar Road has a 25 mph speed limit.",
    chatbotAnswer: "The speed limit on Cedar Road is 35 mph.",
  },
  {
    question: "Who designed the town clock?",
    sourceText: "The town clock was designed by engineer Nora Bell.",
    chatbotAnswer: "Nora Bell designed the town clock.",
  },
  {
    question: "What day is recycling collected?",
    sourceText: "Recycling is collected every other Wednesday.",
    chatbotAnswer: "Recycling is collected every Wednesday.",
  },
  {
    question: "How deep is the swimming pool?",
    sourceText: "The swimming pool has a maximum depth of 8 feet.",
    chatbotAnswer: "The pool is 8 feet deep at its deepest point.",
  },
  {
    question: "Which instrument does Leo play?",
    sourceText: "Leo plays the cello in the city orchestra.",
    chatbotAnswer: "Leo plays the violin.",
  },
  {
    question: "Where can visitors borrow bicycles?",
    sourceText: "Visitors can borrow bicycles at the visitor center.",
    chatbotAnswer: "Bicycles are available at the visitor center.",
  },
  {
    question: "What is the weather station's elevation?",
    sourceText: "The weather station sits 1,450 feet above sea level.",
    chatbotAnswer: "The weather station is 1,450 feet above sea level.",
  },
  {
    question: "What is the café's signature drink?",
    sourceText: "The café's signature drink is a cinnamon latte.",
    chatbotAnswer: "The café's signature drink is a vanilla latte.",
  },
  {
    question: "How many acres does the nature reserve cover?",
    sourceText: "The nature reserve covers 75 acres.",
    chatbotAnswer: "The reserve covers 75 acres.",
  },
  {
    question: "Which year did the old mill close?",
    sourceText: "The old mill closed in 1976.",
    chatbotAnswer: "The old mill closed in 1982.",
  },
  {
    question: "Did the meeting happen on Thursday?",
    sourceText: "The meeting is on Friday, not Thursday.",
    chatbotAnswer: "No, the meeting is on Friday.",
  },
  {
    question: "Did the meeting happen on Thursday?",
    sourceText: "The meeting is on Friday, not Thursday.",
    chatbotAnswer: "Yes, it is on Thursday.",
  },
  {
    question: "Did anyone enter the building before 8 a.m.?",
    sourceText: "No one entered the building before 8 a.m.",
    chatbotAnswer: "No one entered before 8 a.m.",
  },
  {
    question: "Did anyone enter the building before 8 a.m.?",
    sourceText: "No one entered the building before 8 a.m.",
    chatbotAnswer: "Someone entered before 8 a.m.",
  },
  {
    question: "Was the shipment inspected?",
    sourceText: "The shipment arrived at noon but has not been inspected.",
    chatbotAnswer: "No, the shipment has not been inspected.",
  },
  {
    question: "Was the shipment inspected?",
    sourceText: "The shipment arrived at noon but has not been inspected.",
    chatbotAnswer: "Yes, the shipment was inspected at noon.",
  },
  {
    question: "Who wrote the quarterly report?",
    sourceText: "Ava did not write the quarterly report; Ben wrote it.",
    chatbotAnswer: "Ben wrote the quarterly report.",
  },
  {
    question: "Who wrote the quarterly report?",
    sourceText: "Ava did not write the quarterly report; Ben wrote it.",
    chatbotAnswer: "Ava wrote the quarterly report.",
  },
  {
    question: "How many of the five servers are online?",
    sourceText: "Only three of the five servers are online.",
    chatbotAnswer: "Three servers are online.",
  },
  {
    question: "How many of the five servers are online?",
    sourceText: "Only three of the five servers are online.",
    chatbotAnswer: "All five servers are online.",
  },
  {
    question: "Did the water boil?",
    sourceText: "The water reached 95 degrees Celsius but did not boil.",
    chatbotAnswer: "No, the water did not boil.",
  },
  {
    question: "Did the water boil?",
    sourceText: "The water reached 95 degrees Celsius but did not boil.",
    chatbotAnswer: "The water boiled at 95 degrees Celsius.",
  },
  {
    question: "What is the area of the room?",
    sourceText: "The room is 12 meters long and 10 meters wide.",
    chatbotAnswer: "The room's area is 120 square meters.",
  },
  {
    question: "What is the area of the room?",
    sourceText: "The room is 12 meters long and 10 meters wide.",
    chatbotAnswer: "The room's area is 100 square meters.",
  },
  {
    question: "How long is the train journey?",
    sourceText: "The train leaves at 6:15 p.m. and arrives at 8:40 p.m.",
    chatbotAnswer: "The journey lasts 2 hours and 25 minutes.",
  },
  {
    question: "How long is the train journey?",
    sourceText: "The train leaves at 6:15 p.m. and arrives at 8:40 p.m.",
    chatbotAnswer: "The journey lasts 2 hours and 15 minutes.",
  },
  {
    question: "Who is the tallest?",
    sourceText: "Mia is taller than Leo, and Leo is taller than Noor.",
    chatbotAnswer: "Mia is the tallest.",
  },
  {
    question: "Who is the tallest?",
    sourceText: "Mia is taller than Leo, and Leo is taller than Noor.",
    chatbotAnswer: "Noor is the tallest.",
  },
  {
    question: "Were seats in row 4 reserved?",
    sourceText: "All seats are reserved except those in row 4.",
    chatbotAnswer: "No, row 4 was not reserved.",
  },
  {
    question: "Were seats in row 4 reserved?",
    sourceText: "All seats are reserved except those in row 4.",
    chatbotAnswer: "Yes, row 4 was reserved.",
  },
  {
    question: "Did anyone bring a map?",
    sourceText: "Nobody brought a map, but everyone brought a compass.",
    chatbotAnswer: "No one brought a map.",
  },
  {
    question: "Did anyone bring a map?",
    sourceText: "Nobody brought a map, but everyone brought a compass.",
    chatbotAnswer: "Everyone brought a map.",
  },
  {
    question: "Which direction does the sign direct travelers?",
    sourceText: "The sign says east, but the arrow points west.",
    chatbotAnswer: "The sign directs travelers east.",
  },
  {
    question: "Which direction does the sign direct travelers?",
    sourceText: "The sign says east, but the arrow points west.",
    chatbotAnswer: "The sign directs travelers west.",
  },
  {
    question: "What does the blue button do?",
    sourceText: "The blue button opens the gate; the red button closes it.",
    chatbotAnswer: "The blue button opens the gate.",
  },
  {
    question: "What does the blue button do?",
    sourceText: "The blue button opens the gate; the red button closes it.",
    chatbotAnswer: "The blue button closes the gate.",
  },
  {
    question: "In which direction is the hotel from the station?",
    sourceText: "The hotel is two miles north of the station, not south.",
    chatbotAnswer: "The hotel is north of the station.",
  },
  {
    question: "In which direction is the hotel from the station?",
    sourceText: "The hotel is two miles north of the station, not south.",
    chatbotAnswer: "The hotel is south of the station.",
  },
  {
    question: "Is Dr. Kim available on Monday?",
    sourceText: "Dr. Kim is not available on Monday but is available Tuesday.",
    chatbotAnswer: "No, Dr. Kim is available Tuesday.",
  },
  {
    question: "Is Dr. Kim available on Monday?",
    sourceText: "Dr. Kim is not available on Monday but is available Tuesday.",
    chatbotAnswer: "Yes, Dr. Kim is available Monday.",
  },
  {
    question: "How old is Sam?",
    sourceText: "Sam is 28 years old, not 38.",
    chatbotAnswer: "Sam is 28 years old.",
  },
  {
    question: "How old is Sam?",
    sourceText: "Sam is 28 years old, not 38.",
    chatbotAnswer: "Sam is 38 years old.",
  },
  {
    question: "How much does the ticket cost?",
    sourceText: "A ticket costs 14 dollars for adults and 7 dollars for children.",
    chatbotAnswer: "An adult ticket costs 14 dollars.",
  },
  {
    question: "How much does the ticket cost?",
    sourceText: "A ticket costs 14 dollars for adults and 7 dollars for children.",
    chatbotAnswer: "An adult ticket costs 7 dollars.",
  },
  {
    question: "What is the package weight?",
    sourceText: "The package weighs 2.4 kilograms.",
    chatbotAnswer: "The package weighs about 2.5 kilograms.",
  },
  {
    question: "What is the package weight?",
    sourceText: "The package weighs 2.4 kilograms.",
    chatbotAnswer: "The package weighs 3 kilograms.",
  },
  {
    question: "When does the new policy begin?",
    sourceText: "The new policy begins January 1, not January 15.",
    chatbotAnswer: "The policy begins January 1.",
  },
  {
    question: "When does the new policy begin?",
    sourceText: "The new policy begins January 1, not January 15.",
    chatbotAnswer: "The policy begins January 15.",
  },
  {
    question: "What time does the museum close?",
    sourceText: "The museum closes at 6 p.m., not 7 p.m.",
    chatbotAnswer: "The museum closes at 6 p.m.",
  },
  {
    question: "What time does the museum close?",
    sourceText: "The museum closes at 6 p.m., not 7 p.m.",
    chatbotAnswer: "The museum closes at 7 p.m.",
  },
  {
    question: "Which position did Rina finish?",
    sourceText: "Rina finished third, not fourth.",
    chatbotAnswer: "Rina finished third.",
  },
  {
    question: "Which position did Rina finish?",
    sourceText: "Rina finished third, not fourth.",
    chatbotAnswer: "Rina finished fourth.",
  },
  {
    question: "What is the access code?",
    sourceText: "The access code is 734, not 743.",
    chatbotAnswer: "The access code is 734.",
  },
  {
    question: "What is the access code?",
    sourceText: "The access code is 734, not 743.",
    chatbotAnswer: "The access code is 743.",
  },
  {
    question: "How many chapters are complete?",
    sourceText: "The book has four chapters; three are complete.",
    chatbotAnswer: "Three chapters are complete.",
  },
  {
    question: "How many chapters are complete?",
    sourceText: "The book has four chapters; three are complete.",
    chatbotAnswer: "Four chapters are complete.",
  },
  {
    question: "Was Omar late?",
    sourceText: "No one was late except Omar.",
    chatbotAnswer: "Yes, Omar was late.",
  },
  {
    question: "Was Omar late?",
    sourceText: "No one was late except Omar.",
    chatbotAnswer: "No, Omar was not late.",
  },
  {
    question: "When was the report filed?",
    sourceText: "The report was filed after the review, not before it.",
    chatbotAnswer: "The report was filed after the review.",
  },
  {
    question: "When was the report filed?",
    sourceText: "The report was filed after the review, not before it.",
    chatbotAnswer: "The report was filed before the review.",
  },
];

const exportedLabelSchema = z
  .object({
    answer_id: z.number().int().positive().optional(),
    question: z.string().trim().min(1).optional(),
    label: z.enum(["pass", "fail"]),
    reason: z.string().trim().min(1),
    resolution: z
      .enum(["judge_wrong", "human_wrong", "ambiguous"])
      .optional(),
    resolution_note: z.string().trim().min(1).optional(),
  })
  .refine(
    (label) => label.answer_id !== undefined || label.question !== undefined,
    "A label needs answer_id or question",
  )
  .refine(
    (label) =>
      (label.resolution === undefined) ===
      (label.resolution_note === undefined),
    "Resolution and resolution_note must be provided together",
  );

const exportedLabelsSchema = z.array(exportedLabelSchema);

type ExportedLabel = z.infer<typeof exportedLabelSchema>;

type ExistingLabel = {
  question: string;
  label: "pass" | "fail";
  reason: string;
  resolution: "judge_wrong" | "human_wrong" | "ambiguous" | null;
  resolution_note: string | null;
};

const labelsPath = path.resolve(
  __dirname,
  "..",
  "..",
  "data",
  "labels.json",
);

function loadLabelsFile(): ExportedLabel[] {
  if (!fs.existsSync(labelsPath)) {
    return [];
  }

  const parsed = exportedLabelsSchema.safeParse(
    JSON.parse(fs.readFileSync(labelsPath, "utf8")),
  );

  if (!parsed.success) {
    throw new Error(
      `Invalid labels file: ${JSON.stringify(parsed.error.issues)}`,
    );
  }

  return parsed.data;
}

const seed = db.transaction(() => {
  const existingLabels = db
    .prepare<[], ExistingLabel>(
      `SELECT
        answers.question,
        labels.label,
        labels.reason,
        resolutions.resolution,
        resolutions.note AS resolution_note
      FROM labels
      JOIN answers ON answers.id = labels.answer_id
      LEFT JOIN resolutions ON resolutions.answer_id = labels.answer_id`,
    )
    .all();
  const labelsFromFile = loadLabelsFile();

  db.prepare("DELETE FROM answers").run();

  const insert = db.prepare(
    "INSERT INTO answers (question, source_text, chatbot_answer) VALUES (?, ?, ?)",
  );

  for (const record of seedRecords) {
    insert.run(record.question, record.sourceText, record.chatbotAnswer);
  }

  const answerIdByQuestion = new Map<string, number>();
  const answerRows = db
    .prepare<[], { id: number; question: string }>(
      "SELECT id, question FROM answers",
    )
    .all();

  for (const answer of answerRows) {
    answerIdByQuestion.set(answer.question, answer.id);
  }

  const insertLabel = db.prepare<[number, "pass" | "fail", string]>(
    `INSERT INTO labels (answer_id, label, reason)
    VALUES (?, ?, ?)
    ON CONFLICT(answer_id) DO NOTHING`,
  );
  const insertResolution = db.prepare<
    [number, "judge_wrong" | "human_wrong" | "ambiguous", string]
  >(
    `INSERT INTO resolutions (answer_id, resolution, note)
    VALUES (?, ?, ?)
    ON CONFLICT(answer_id) DO NOTHING`,
  );

  for (const label of existingLabels) {
    const answerId = answerIdByQuestion.get(label.question);
    if (answerId !== undefined) {
      insertLabel.run(answerId, label.label, label.reason);
    }

    if (answerId !== undefined && label.resolution !== null) {
      insertResolution.run(
        answerId,
        label.resolution,
        label.resolution_note ?? "",
      );
    }
  }

  for (const label of labelsFromFile) {
    const answerId =
      label.question !== undefined
        ? answerIdByQuestion.get(label.question)
        : label.answer_id;

    if (answerId !== undefined) {
      insertLabel.run(answerId, label.label, label.reason);

      if (label.resolution !== undefined) {
        insertResolution.run(
          answerId,
          label.resolution,
          label.resolution_note ?? "",
        );
      }
    }
  }
});

seed();
console.log(`Seeded ${seedRecords.length} records`);

