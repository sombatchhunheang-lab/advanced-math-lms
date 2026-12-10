import { DbClient } from '../client.js';
import { SeedContext } from './usersAndClasses.js';

interface QuestionSeed {
  grade: 4 | 5 | 6 | 7;
  topicNumber: number;
  topic: string;
  questionType:
    | 'multiple_choice'
    | 'true_false'
    | 'fill_blank'
    | 'numerical'
    | 'short_answer'
    | 'proof_explanation'
    | 'word_problem';
  difficulty: 'beginner' | 'easy' | 'medium' | 'hard' | 'advanced';
  promptEn: string;
  promptKm: string;
  correctAnswer: string;
  acceptedAnswers?: string[];
  hintEn: string;
  hintKm: string;
  solutionEn: string;
  solutionKm: string;
  points: number;
  isAutoGradable: boolean;
  choices?: Array<{ label: string; textEn: string; textKm: string; isCorrect: boolean }>;
}

const QUESTIONS: QuestionSeed[] = [
  // GRADE 4
  {
    grade: 4, topicNumber: 1, topic: 'Number Systems', questionType: 'multiple_choice', difficulty: 'beginner',
    promptEn: 'What is the place value of the digit 6 in 46,820?',
    promptKm: 'តើលេខ 6 ក្នុងចំនួន 46,820 មានតម្លៃខ្ទង់ប៉ុន្មាន?',
    correctAnswer: 'B', hintEn: 'Count place values from right: ones, tens, hundreds, thousands.', hintKm: 'រាប់ខ្ទង់ពីស្តាំ៖ រាយ ដប់ រយ ពាន់។',
    solutionEn: '6 is in the thousands place, so its value is 6,000.', solutionKm: 'លេខ 6 នៅខ្ទង់ពាន់ ដូច្នេះមានតម្លៃ 6,000។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: '600', textKm: '600', isCorrect: false },
      { label: 'B', textEn: '6,000', textKm: '6,000', isCorrect: true },
      { label: 'C', textEn: '60,000', textKm: '60,000', isCorrect: false },
      { label: 'D', textEn: '60', textKm: '60', isCorrect: false },
    ],
  },
  {
    grade: 4, topicNumber: 3, topic: 'Addition', questionType: 'numerical', difficulty: 'beginner',
    promptEn: 'Calculate: 1,245 + 3,655',
    promptKm: 'គណនា៖ 1,245 + 3,655',
    correctAnswer: '4900', acceptedAnswers: ['4,900', '4900'], hintEn: 'Add ones: 5+5=10, carry 1.', hintKm: 'បូកខ្ទង់រាយ 5+5=10 ត្រាទុក 1។',
    solutionEn: '1,245 + 3,655 = 4,900.', solutionKm: '1,245 + 3,655 = 4,900។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 4, topic: 'Subtraction', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'Calculate: 5,000 − 2,340',
    promptKm: 'គណនា៖ 5,000 − 2,340',
    correctAnswer: '2660', acceptedAnswers: ['2,660', '2660'], hintEn: 'Borrow across zeros carefully.', hintKm: 'ខ្ចីពីខ្ទង់ពាន់ដោយប្រុងប្រយ័ត្ន។',
    solutionEn: '5,000 − 2,340 = 2,660.', solutionKm: '5,000 − 2,340 = 2,660។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 5, topic: 'Multiplication', questionType: 'fill_blank', difficulty: 'easy',
    promptEn: 'Fill in the blank: 25 × 16 = ___',
    promptKm: 'បំពេញចន្លោះ៖ 25 × 16 = ___',
    correctAnswer: '400', hintEn: 'Think of 25 × 4 × 4.', hintKm: 'គិតជា 25 × 4 × 4។',
    solutionEn: '25 × 4 = 100, and 100 × 4 = 400.', solutionKm: '25 × 4 = 100 និង 100 × 4 = 400។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 6, topic: 'Division', questionType: 'multiple_choice', difficulty: 'easy',
    promptEn: 'What is 144 ÷ 12?',
    promptKm: 'តើ 144 ÷ 12 ស្មើប៉ុន្មាន?',
    correctAnswer: 'C', hintEn: '12 × ? = 144', hintKm: '12 × ? = 144',
    solutionEn: '12 × 12 = 144, so 144 ÷ 12 = 12.', solutionKm: '12 × 12 = 144 ដូច្នេះចម្លើយគឺ 12។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: '10', textKm: '10', isCorrect: false },
      { label: 'B', textEn: '11', textKm: '11', isCorrect: false },
      { label: 'C', textEn: '12', textKm: '12', isCorrect: true },
      { label: 'D', textEn: '14', textKm: '14', isCorrect: false },
    ],
  },
  {
    grade: 4, topicNumber: 8, topic: 'Fractions', questionType: 'fill_blank', difficulty: 'medium',
    promptEn: 'Add the fractions: 2/7 + 3/7 = ___',
    promptKm: 'បូកប្រភាគ៖ 2/7 + 3/7 = ___',
    correctAnswer: '5/7', hintEn: 'Keep the same denominator 7 and add numerators.', hintKm: 'រក្សាភាគបែង 7 រួចបូកភាគយក។',
    solutionEn: '(2 + 3)/7 = 5/7.', solutionKm: '(2 + 3)/7 = 5/7។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 21, topic: 'Perimeter', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Find the perimeter (in cm) of a rectangle with length 9 cm and width 4 cm.',
    promptKm: 'រកបរិមាត្រ (គិតជា cm) នៃចតុកោណកែងមានបណ្តោយ 9 cm និងទទឹង 4 cm។',
    correctAnswer: '26', hintEn: 'P = 2 × (length + width)', hintKm: 'P = 2 × (បណ្តោយ + ទទឹង)',
    solutionEn: 'P = 2 × (9 + 4) = 2 × 13 = 26 cm.', solutionKm: 'P = 2 × (9 + 4) = 26 cm។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 22, topic: 'Area', questionType: 'word_problem', difficulty: 'medium',
    promptEn: 'A square garden has a side length of 8 meters. What is its area in square meters?',
    promptKm: 'សួនរាងការ៉េមានជ្រុង 8 ម៉ែត្រ។ តើក្រឡាផ្ទៃវាស្មើប៉ុន្មានម៉ែត្រការ៉េ?',
    correctAnswer: '64', hintEn: 'Area of square = side × side.', hintKm: 'ក្រឡាផ្ទៃការ៉េ = ជ្រុង × ជ្រុង។',
    solutionEn: '8 × 8 = 64 m².', solutionKm: '8 × 8 = 64 ម៉ែត្រការ៉េ។',
    points: 15, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 17, topic: 'Angles', questionType: 'true_false', difficulty: 'beginner',
    promptEn: 'True or False: A right angle measures exactly 90 degrees.',
    promptKm: 'ត្រូវ ឬ ខុស៖ មុំកែងមានរង្វាស់ស្មើនឹង 90 ដឺក្រេ។',
    correctAnswer: 'A', hintEn: 'Think of the corner of a square.', hintKm: 'នឹកដល់ជ្រុងនៃការ៉េ។',
    solutionEn: 'True! A right angle is always 90°.', solutionKm: 'ត្រឹមត្រូវ! មុំកែងស្មើ 90° ជានិច្ច។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: 'True', textKm: 'ត្រូវ (True)', isCorrect: true },
      { label: 'B', textEn: 'False', textKm: 'ខុស (False)', isCorrect: false },
    ],
  },
  {
    grade: 4, topicNumber: 29, topic: 'Financial Mathematics', questionType: 'word_problem', difficulty: 'hard',
    promptEn: 'Bopha buys 3 notebooks at 2,000 Riels each and pays with a 10,000 Riel note. How much change (in Riels) does she receive?',
    promptKm: 'បុប្ផាទិញសៀវភៅ 3 ក្បាល តម្លៃ 2,000 រៀលក្នុងមួយក្បាល ហើយឱ្យលុយ 10,000 រៀល។ តើនាងទទួលបានប្រាក់អាប់ប៉ុន្មានរៀល?',
    correctAnswer: '4000', acceptedAnswers: ['4,000', '4000'], hintEn: 'First find total cost: 3 × 2,000.', hintKm: 'រកតម្លៃសរុបមុន៖ 3 × 2,000។',
    solutionEn: 'Total cost = 6,000 Riels. Change = 10,000 − 6,000 = 4,000 Riels.', solutionKm: 'តម្លៃសរុប = 6,000 រៀល។ ប្រាក់អាប់ = 10,000 − 6,000 = 4,000 រៀល។',
    points: 15, isAutoGradable: true,
  },
  {
    grade: 4, topicNumber: 7, topic: 'Factors and Multiples', questionType: 'short_answer', difficulty: 'advanced',
    promptEn: 'Explain why 12 is both a multiple of 3 and a factor of 24.',
    promptKm: 'ចូរពន្យល់ហេតុអ្វីបានជា 12 ជាពហុគុណរបស់ 3 និងជាតួចែករបស់ 24។',
    correctAnswer: '3×4=12 and 24÷12=2', hintEn: 'Show multiplication for multiple and division for factor.', hintKm: 'បង្ហាញផលគុណ និងផលចែកដាច់។',
    solutionEn: '12 = 3 × 4 (so 12 is a multiple of 3), and 24 ÷ 12 = 2 with remainder 0 (so 12 is a factor of 24).',
    solutionKm: '12 = 3 × 4 (ពហុគុណនៃ 3) និង 24 ÷ 12 = 2 សំណល់ 0 (តួចែកនៃ 24)។',
    points: 15, isAutoGradable: false,
  },

  // GRADE 5
  {
    grade: 5, topicNumber: 8, topic: 'Fractions', questionType: 'multiple_choice', difficulty: 'easy',
    promptEn: 'Compute: 1/3 + 1/6',
    promptKm: 'គណនា៖ 1/3 + 1/6',
    correctAnswer: 'B', hintEn: 'Convert 1/3 to 2/6.', hintKm: 'បំប្លែង 1/3 ទៅជា 2/6។',
    solutionEn: '1/3 + 1/6 = 2/6 + 1/6 = 3/6 = 1/2.', solutionKm: '2/6 + 1/6 = 3/6 = 1/2។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: '2/9', textKm: '2/9', isCorrect: false },
      { label: 'B', textEn: '1/2', textKm: '1/2', isCorrect: true },
      { label: 'C', textEn: '1/3', textKm: '1/3', isCorrect: false },
      { label: 'D', textEn: '5/6', textKm: '5/6', isCorrect: false },
    ],
  },
  {
    grade: 5, topicNumber: 10, topic: 'Decimal Numbers', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'Calculate: 4.75 + 3.68',
    promptKm: 'គណនា៖ 4.75 + 3.68',
    correctAnswer: '8.43', hintEn: 'Line up the decimal points.', hintKm: 'តម្រៀបក្បៀសទសភាគឱ្យត្រង់គ្នា។',
    solutionEn: '4.75 + 3.68 = 8.43.', solutionKm: '4.75 + 3.68 = 8.43។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 11, topic: 'Percentages', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'What is 25% of 80?',
    promptKm: 'តើ 25% នៃ 80 ស្មើប៉ុន្មាន?',
    correctAnswer: '20', hintEn: '25% is 1/4.', hintKm: '25% ស្មើនឹង 1/4។',
    solutionEn: '0.25 × 80 = 20.', solutionKm: '0.25 × 80 = 20។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 18, topic: 'Triangles', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Find the area (in cm²) of a triangle with base 12 cm and height 5 cm.',
    promptKm: 'រកក្រឡាផ្ទៃត្រីកោណ (ជា cm²) ដែលមានបាត 12 cm និងកម្ពស់ 5 cm។',
    correctAnswer: '30', hintEn: 'Area = ½ × base × height', hintKm: 'A = ½ × បាត × កម្ពស់',
    solutionEn: 'A = 0.5 × 12 × 5 = 30 cm².', solutionKm: 'A = 0.5 × 12 × 5 = 30 cm²។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 23, topic: 'Volume', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Find the volume (in cm³) of a cuboid with length 5 cm, width 4 cm, and height 3 cm.',
    promptKm: 'រកមាឌប្រអប់កែង (ជា cm³) ដែលមានបណ្តោយ 5 cm ទទឹង 4 cm និងកម្ពស់ 3 cm។',
    correctAnswer: '60', hintEn: 'V = l × w × h', hintKm: 'V = បណ្តោយ × ទទឹង × កម្ពស់',
    solutionEn: 'V = 5 × 4 × 3 = 60 cm³.', solutionKm: 'V = 5 × 4 × 3 = 60 cm³។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 2, topic: 'Whole Numbers', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Evaluate using order of operations: 15 + 4 × 6 − 9',
    promptKm: 'គណនាតាមលំដាប់ប្រមាណវិធី៖ 15 + 4 × 6 − 9',
    correctAnswer: '30', hintEn: 'Multiply 4 × 6 first.', hintKm: 'គុណ 4 × 6 មុនគេ។',
    solutionEn: '4 × 6 = 24; 15 + 24 − 9 = 30.', solutionKm: '4 × 6 = 24; 15 + 24 − 9 = 30។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 12, topic: 'Ratios and Proportions', questionType: 'fill_blank', difficulty: 'hard',
    promptEn: 'Simplify the ratio 12 : 18 to lowest terms (format a:b).',
    promptKm: 'សម្រួលផលធៀប 12 : 18 ជាទម្រង់សាមញ្ញបំផុត (a:b)។',
    correctAnswer: '2:3', hintEn: 'Divide both numbers by GCD(12, 18) = 6.', hintKm: 'ចែកទាំងពីរនឹង 6។',
    solutionEn: '12÷6 : 18÷6 = 2:3.', solutionKm: '12÷6 : 18÷6 = 2:3។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 27, topic: 'Mean, Median, and Mode', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'Find the mean (average) of: 6, 8, 10, 12',
    promptKm: 'រកមធ្យមភាគនៃ 6, 8, 10, 12',
    correctAnswer: '9', hintEn: 'Sum ÷ 4', hintKm: 'ផលបូក ÷ 4',
    solutionEn: '(6 + 8 + 10 + 12) ÷ 4 = 36 ÷ 4 = 9.', solutionKm: '36 ÷ 4 = 9។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 5, topicNumber: 18, topic: 'Triangles', questionType: 'true_false', difficulty: 'beginner',
    promptEn: 'True or False: The sum of the three interior angles in any triangle is 180°.',
    promptKm: 'ត្រូវ ឬ ខុស៖ ផលបូកមុំក្នុងទាំងបីនៃត្រីកោណណាមួយស្មើ 180°។',
    correctAnswer: 'A', hintEn: 'Think of a straight line.', hintKm: 'ស្មើនឹងមុំរាប។',
    solutionEn: 'True! Every Euclidean triangle has interior angles summing to 180°.', solutionKm: 'ត្រឹមត្រូវ! មុំក្នុងត្រីកោណបូកចូលគ្នាស្មើ 180°។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: 'True', textKm: 'ត្រូវ (True)', isCorrect: true },
      { label: 'B', textEn: 'False', textKm: 'ខុស (False)', isCorrect: false },
    ],
  },
  {
    grade: 5, topicNumber: 30, topic: 'Mathematical Problem Solving', questionType: 'proof_explanation', difficulty: 'advanced',
    promptEn: 'Explain step-by-step why 3/4 is greater than 2/3.',
    promptKm: 'ចូរពន្យល់តាមលំដាប់ថាហេតុអ្វីបានជា 3/4 ធំជាង 2/3។',
    correctAnswer: '9/12 > 8/12', hintEn: 'Convert both fractions to denominator 12.', hintKm: 'បំប្លែងប្រភាគទាំងពីរទៅភាគបែង 12។',
    solutionEn: '3/4 = 9/12 and 2/3 = 8/12. Since 9/12 > 8/12, 3/4 > 2/3.', solutionKm: '3/4 = 9/12 និង 2/3 = 8/12 ដូច្នេះ 3/4 > 2/3។',
    points: 15, isAutoGradable: false,
  },

  // GRADE 6
  {
    grade: 6, topicNumber: 13, topic: 'Integers', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'Evaluate: (−12) + 5 − (−3)',
    promptKm: 'គណនា៖ (−12) + 5 − (−3)',
    correctAnswer: '-4', hintEn: 'Subtracting −3 is the same as adding +3.', hintKm: '−(−3) ស្មើនឹង +3។',
    solutionEn: '−12 + 5 + 3 = −7 + 3 = −4.', solutionKm: '−12 + 5 + 3 = −4។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 15, topic: 'Equations', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Solve for x: 2x + 5 = 15',
    promptKm: 'ដោះស្រាយរក x៖ 2x + 5 = 15',
    correctAnswer: '5', hintEn: 'Subtract 5 from both sides first.', hintKm: 'ដក 5 ពីអង្គទាំងសងខាងជាមុន។',
    solutionEn: '2x = 15 − 5 = 10 → x = 10 ÷ 2 = 5.', solutionKm: '2x = 10 → x = 5។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 20, topic: 'Circles', questionType: 'multiple_choice', difficulty: 'medium',
    promptEn: 'Using π ≈ 3.14, what is the area of a circle with radius 5 cm?',
    promptKm: 'ដោយប្រើ π ≈ 3.14 តើក្រឡាផ្ទៃរង្វង់កាំ 5 cm ស្មើប៉ុន្មាន?',
    correctAnswer: 'C', hintEn: 'A = π × r²', hintKm: 'A = π × r²',
    solutionEn: 'A = 3.14 × 5² = 3.14 × 25 = 78.5 cm².', solutionKm: 'A = 3.14 × 25 = 78.5 cm²។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: '31.4 cm²', textKm: '31.4 cm²', isCorrect: false },
      { label: 'B', textEn: '15.7 cm²', textKm: '15.7 cm²', isCorrect: false },
      { label: 'C', textEn: '78.5 cm²', textKm: '78.5 cm²', isCorrect: true },
      { label: 'D', textEn: '50 cm²', textKm: '50 cm²', isCorrect: false },
    ],
  },
  {
    grade: 6, topicNumber: 11, topic: 'Percentages', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'A jacket price rises from $40 to $50. What is the percentage increase?',
    promptKm: 'អាវមួយឡើងថ្លៃពី $40 ទៅ $50។ តើកើនឡើងប៉ុន្មានភាគរយ?',
    correctAnswer: '25', acceptedAnswers: ['25', '25%'], hintEn: '((New − Original) / Original) × 100', hintKm: '((ថ្មី − ដើម) / ដើម) × 100',
    solutionEn: '(10 / 40) × 100 = 25%.', solutionKm: '(10 / 40) × 100 = 25%។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 27, topic: 'Mean, Median, and Mode', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'Find the median of: 14, 5, 9, 18, 7',
    promptKm: 'រកមេដ្យាននៃ 14, 5, 9, 18, 7',
    correctAnswer: '9', hintEn: 'Sort the numbers from smallest to largest first.', hintKm: 'រៀបលំដាប់ពីតូចទៅធំជាមុន។',
    solutionEn: 'Sorted: 5, 7, 9, 14, 18 → middle number is 9.', solutionKm: '5, 7, 9, 14, 18 → មេដ្យានគឺ 9។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 29, topic: 'Financial Mathematics', questionType: 'word_problem', difficulty: 'hard',
    promptEn: 'A shopkeeper buys a backpack for $20 and sells it for $26. What is the profit percentage?',
    promptKm: 'អ្នកលក់ទិញកាតាបតម្លៃ $20 ហើយលក់ចេញ $26។ តើគាត់ចំណេញប៉ុន្មានភាគរយ?',
    correctAnswer: '30', acceptedAnswers: ['30', '30%'], hintEn: 'Profit = 26 − 20 = 6. Divide by Cost Price $20.', hintKm: 'ចំណេញ = $6 ចែកនឹងថ្លៃដើម $20។',
    solutionEn: '(6 / 20) × 100 = 30%.', solutionKm: '(6 / 20) × 100 = 30%។',
    points: 15, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 8, topic: 'Fractions', questionType: 'fill_blank', difficulty: 'hard',
    promptEn: 'Divide and simplify: 3/4 ÷ 1/2 = ___',
    promptKm: 'ចែក និងសម្រួល៖ 3/4 ÷ 1/2 = ___',
    correctAnswer: '3/2', acceptedAnswers: ['3/2', '1.5'], hintEn: 'Multiply 3/4 by the reciprocal 2/1.', hintKm: 'គុណ 3/4 នឹង 2/1។',
    solutionEn: '3/4 × 2/1 = 6/4 = 3/2.', solutionKm: '3/4 × 2/1 = 6/4 = 3/2។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 28, topic: 'Probability', questionType: 'fill_blank', difficulty: 'medium',
    promptEn: 'A bag has 3 red marbles and 5 blue marbles. What is the probability of picking a red marble (as a fraction)?',
    promptKm: 'ថង់មួយមានឃ្លីក្រហម 3 និងខៀវ 5។ តើប្រូបាប៊ីលីតេចាប់បានឃ្លីក្រហមស្មើប៉ុន្មាន (ជាប្រភាគ)?',
    correctAnswer: '3/8', hintEn: 'Favorable / Total = 3 / (3 + 5)', hintKm: 'ចំនួនករណីស្រប / សរុប',
    solutionEn: 'Total = 8 marbles, red = 3 → P(red) = 3/8.', solutionKm: 'សរុប 8 ក្រហម 3 → 3/8។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 6, topicNumber: 14, topic: 'Algebra', questionType: 'short_answer', difficulty: 'advanced',
    promptEn: 'Use the distributive property to expand 4(2x + 3) and explain why it equals 8x + 12.',
    promptKm: 'ប្រើលក្ខណៈបំបែកដើម្បីពន្លាត 4(2x + 3) ហើយពន្យល់ហេតុអ្វីស្មើ 8x + 12។',
    correctAnswer: '8x + 12', hintEn: 'Multiply 4 by both 2x and 3.', hintKm: 'គុណ 4 នឹង 2x និង 4 នឹង 3។',
    solutionEn: '4(2x + 3) = 4·2x + 4·3 = 8x + 12.', solutionKm: '4(2x + 3) = 4×2x + 4×3 = 8x + 12។',
    points: 15, isAutoGradable: false,
  },

  // GRADE 7
  {
    grade: 7, topicNumber: 15, topic: 'Equations', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Solve for x: 5x − 3 = 2x + 12',
    promptKm: 'ដោះស្រាយរក x៖ 5x − 3 = 2x + 12',
    correctAnswer: '5', hintEn: 'Subtract 2x from both sides, then add 3.', hintKm: 'ដក 2x ទាំងសងខាង រួចបូក 3។',
    solutionEn: '3x − 3 = 12 → 3x = 15 → x = 5.', solutionKm: '3x = 15 → x = 5។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 7, topicNumber: 14, topic: 'Algebra', questionType: 'multiple_choice', difficulty: 'hard',
    promptEn: 'Solve the inequality: −2x > 8',
    promptKm: 'ដោះស្រាយវិសមីការ៖ −2x > 8',
    correctAnswer: 'B', hintEn: 'Remember to flip the inequality sign when dividing by −2!', hintKm: 'កុំភ្លេចប្តូរទិសសញ្ញាពេលចែកនឹង −2!',
    solutionEn: 'Dividing by −2 flips > to <: x < −4.', solutionKm: 'ចែកនឹង −2 ត្រូវប្តូរសញ្ញា៖ x < −4។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: 'x > −4', textKm: 'x > −4', isCorrect: false },
      { label: 'B', textEn: 'x < −4', textKm: 'x < −4', isCorrect: true },
      { label: 'C', textEn: 'x > 4', textKm: 'x > 4', isCorrect: false },
      { label: 'D', textEn: 'x < 4', textKm: 'x < 4', isCorrect: false },
    ],
  },
  {
    grade: 7, topicNumber: 29, topic: 'Financial Mathematics', questionType: 'word_problem', difficulty: 'medium',
    promptEn: 'Dara deposits $1,000 in a savings account at 5% simple interest per year for 3 years. How much interest (in $) does he earn?',
    promptKm: 'តារាដាក់ប្រាក់ $1,000 នៅធនាគារដោយអត្រាការប្រាក់ 5% ក្នុង១ឆ្នាំ រយៈពេល 3 ឆ្នាំ។ តើគាត់ទទួលបានការប្រាក់ប៉ុន្មានដុល្លារ?',
    correctAnswer: '150', hintEn: 'I = (P × R × T) / 100', hintKm: 'I = (P × R × T) / 100',
    solutionEn: 'I = (1000 × 5 × 3) / 100 = $150.', solutionKm: 'I = (1000 × 5 × 3) / 100 = $150។',
    points: 15, isAutoGradable: true,
  },
  {
    grade: 7, topicNumber: 13, topic: 'Integers', questionType: 'numerical', difficulty: 'medium',
    promptEn: 'Evaluate: (−3) × 4 − (−10)',
    promptKm: 'គណនា៖ (−3) × 4 − (−10)',
    correctAnswer: '-2', hintEn: 'Multiply (−3)×4 first, then add 10.', hintKm: 'គុណ (−3)×4 មុន រួចបូក 10។',
    solutionEn: '−12 + 10 = −2.', solutionKm: '−12 + 10 = −2។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 7, topicNumber: 12, topic: 'Ratios and Proportions', questionType: 'word_problem', difficulty: 'hard',
    promptEn: '5 workers can paint a school wall in 6 days. Working at the same rate, how many days will 3 workers take?',
    promptKm: 'កម្មករ 5 នាក់លាបពណ៌ជញ្ជាំងសាលារួចក្នុង 6 ថ្ងៃ។ តើកម្មករ 3 នាក់ត្រូវការពេលប៉ុន្មានថ្ងៃ?',
    correctAnswer: '10', hintEn: 'Inverse proportion: total worker-days = 5 × 6 = 30.', hintKm: 'សមាមាត្រច្រាស៖ 5 × 6 = 3 × d។',
    solutionEn: '30 ÷ 3 = 10 days.', solutionKm: '30 ÷ 3 = 10 ថ្ងៃ។',
    points: 15, isAutoGradable: true,
  },
  {
    grade: 7, topicNumber: 28, topic: 'Probability', questionType: 'numerical', difficulty: 'easy',
    promptEn: 'If the probability of rain tomorrow is 0.35, what is the probability that it will NOT rain?',
    promptKm: 'បើប្រូបាប៊ីលីតេភ្លៀងស្អែកស្មើ 0.35 តើប្រូបាប៊ីលីតេមិនភ្លៀងស្មើប៉ុន្មាន?',
    correctAnswer: '0.65', hintEn: 'P(not A) = 1 − P(A)', hintKm: 'P(មិនកើត) = 1 − P(កើត)',
    solutionEn: '1 − 0.35 = 0.65.', solutionKm: '1 − 0.35 = 0.65។',
    points: 10, isAutoGradable: true,
  },
  {
    grade: 7, topicNumber: 17, topic: 'Angles', questionType: 'true_false', difficulty: 'easy',
    promptEn: 'True or False: Vertical (opposite) angles formed by two intersecting lines are always equal.',
    promptKm: 'ត្រូវ ឬ ខុស៖ មុំទល់កំពូលដែលបង្កើតដោយបន្ទាត់ពីរកាត់គ្នាមានរង្វាស់ស្មើគ្នាជានិច្ច។',
    correctAnswer: 'A', hintEn: 'Recall straight line angles (180°).', hintKm: 'មុំទាំងសងខាងបូកចូលគ្នាបាន 180°។',
    solutionEn: 'True! Both vertical angles are supplementary to the same adjacent angle.', solutionKm: 'ត្រឹមត្រូវ! មុំទល់កំពូលស្មើគ្នាជានិច្ច។',
    points: 10, isAutoGradable: true,
    choices: [
      { label: 'A', textEn: 'True', textKm: 'ត្រូវ (True)', isCorrect: true },
      { label: 'B', textEn: 'False', textKm: 'ខុស (False)', isCorrect: false },
    ],
  },
  {
    grade: 7, topicNumber: 18, topic: 'Triangles', questionType: 'proof_explanation', difficulty: 'advanced',
    promptEn: 'Prove why side lengths 3 cm, 4 cm, and 8 cm cannot form a triangle.',
    promptKm: 'ចូរស្រាយបញ្ជាក់ហេតុអ្វីបានជាជ្រុង 3 cm, 4 cm, និង 8 cm មិនអាចបង្កើតជាត្រីកោណបាន។',
    correctAnswer: '3 + 4 = 7 < 8', hintEn: 'Use the Triangle Inequality Theorem.', hintKm: 'ប្រើទ្រឹស្តីបទវិសមភាពត្រីកោណ។',
    solutionEn: 'By the Triangle Inequality Theorem, the sum of any two sides must be strictly greater than the third side. Here 3 + 4 = 7 < 8, so the two shorter sides cannot meet.',
    solutionKm: 'តាមវិសមភាពត្រីកោណ ផលបូកជ្រុងពីរណាមួយត្រូវធំជាងជ្រុងទីបី។ តែ 3 + 4 = 7 < 8 ដូច្នេះមិនអាចបង្កើតជាត្រីកោណបានទេ។',
    points: 20, isAutoGradable: false,
  },
];

export async function seedQuestionsExamsAndActivity(
  db: DbClient,
  ctx: SeedContext,
  chaptersByGradeTopic: Record<string, string>,
  lessonsBySlug: Record<string, string>
): Promise<void> {
  const existingQ = await db.query<{ count: number }>('SELECT COUNT(*)::int AS count FROM questions');
  if ((existingQ.rows[0]?.count || 0) > 0) return;

  const questionIdsByGrade: Record<number, string[]> = { 4: [], 5: [], 6: [], 7: [] };
  const manualQuestionIds: Record<number, string> = {};

  for (const q of QUESTIONS) {
    const chId = chaptersByGradeTopic[`${q.grade}-${q.topicNumber}`] || null;
    const slugPrefix = `g${q.grade}-t${String(q.topicNumber).padStart(2, '0')}-`;
    const lessonSlug = Object.keys(lessonsBySlug).find((s) => s.startsWith(slugPrefix));
    const lessonId = lessonSlug ? lessonsBySlug[lessonSlug] : null;

    const qRes = await db.query<{ id: string }>(
      `INSERT INTO questions (
        grade_id, chapter_id, lesson_id, topic, question_type, difficulty,
        prompt_en, prompt_km, correct_answer, accepted_answers, hint_en, hint_km,
        solution_en, solution_km, points, is_auto_gradable, created_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16,$17)
      RETURNING id`,
      [
        ctx.grades[q.grade],
        chId,
        lessonId,
        q.topic,
        q.questionType,
        q.difficulty,
        q.promptEn,
        q.promptKm,
        q.correctAnswer,
        JSON.stringify(q.acceptedAnswers || []),
        q.hintEn,
        q.hintKm,
        q.solutionEn,
        q.solutionKm,
        q.points,
        q.isAutoGradable,
        ctx.users.teacher1,
      ]
    );

    const qId = qRes.rows[0].id;
    questionIdsByGrade[q.grade].push(qId);
    if (!q.isAutoGradable) manualQuestionIds[q.grade] = qId;

    if (q.choices && q.choices.length > 0) {
      for (let i = 0; i < q.choices.length; i++) {
        const c = q.choices[i];
        await db.query(
          `INSERT INTO question_choices (question_id, label, text_en, text_km, is_correct, order_index)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [qId, c.label, c.textEn, c.textKm, c.isCorrect, i]
        );
      }
    }
  }

  // Create 8 Exams (2 per grade across Grades 4-7)
  const examIdsByGrade: Record<number, string> = {};
  for (const grade of [4, 5, 6, 7] as const) {
    const qIds = questionIdsByGrade[grade];
    const ex1 = await db.query<{ id: string }>(
      `INSERT INTO exams (title_en, title_km, description_en, description_km, grade_id, class_id, exam_type, time_limit_minutes, passing_score_percent, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'chapter_test', 30, 60, $7) RETURNING id`,
      [
        `Grade ${grade} Core Mathematics Assessment`,
        `ការប្រឡងវាយតម្លៃគណិតវិទ្យាថ្នាក់ទី${grade}`,
        `Comprehensive assessment covering numbers, operations, geometry, and problem solving for Grade ${grade}.`,
        `ការប្រឡងគ្របដណ្តប់លើចំនួន ប្រមាណវិធី ធរណីមាត្រ និងចំណោទសម្រាប់ថ្នាក់ទី${grade}។`,
        ctx.grades[grade],
        ctx.classes[grade] || null,
        ctx.users.teacher1,
      ]
    );
    examIdsByGrade[grade] = ex1.rows[0].id;

    for (let i = 0; i < qIds.length; i++) {
      await db.query(
        `INSERT INTO exam_questions (exam_id, question_id, order_index, points) VALUES ($1,$2,$3,10)`,
        [ex1.rows[0].id, qIds[i], i + 1]
      );
    }

    // Second quick quiz per grade
    const ex2 = await db.query<{ id: string }>(
      `INSERT INTO exams (title_en, title_km, description_en, description_km, grade_id, class_id, exam_type, time_limit_minutes, passing_score_percent, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'quiz', 15, 60, $7) RETURNING id`,
      [
        `Grade ${grade} Quick Mastery Quiz`,
        `តេស្តរហ័សថ្នាក់ទី${grade}`,
        `Fast 15-minute mastery check.`,
        `តេស្តរយៈពេល ១៥ នាទី។`,
        ctx.grades[grade],
        ctx.classes[grade] || null,
        ctx.users.teacher2,
      ]
    );
    for (let i = 0; i < Math.min(4, qIds.length); i++) {
      await db.query(
        `INSERT INTO exam_questions (exam_id, question_id, order_index, points) VALUES ($1,$2,$3,10)`,
        [ex2.rows[0].id, qIds[i], i + 1]
      );
    }
  }

  // Seed realistic lesson progress & exam attempts so Analytics & Teacher Manual Grading Queue work immediately
  const studentMap: Array<{ grade: 4 | 5 | 6 | 7; userId: string }> = [
    { grade: 4, userId: ctx.users.student4 },
    { grade: 5, userId: ctx.users.student5 },
    { grade: 6, userId: ctx.users.student6 },
    { grade: 7, userId: ctx.users.student7 },
  ];

  for (const s of studentMap) {
    const gradeSlugs = Object.keys(lessonsBySlug).filter((k) => k.startsWith(`g${s.grade}-`)).slice(0, 4);
    for (let i = 0; i < gradeSlugs.length; i++) {
      const completed = i < 2;
      await db.query(
        `INSERT INTO lesson_progress (student_id, lesson_id, status, progress_percent, time_spent_seconds, quiz_score, completed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,
        [
          s.userId,
          lessonsBySlug[gradeSlugs[i]],
          completed ? 'completed' : 'in_progress',
          completed ? 100 : 50,
          900 + i * 300,
          completed ? 85 + i * 5 : null,
          completed ? new Date().toISOString() : null,
        ]
      );
    }

    // Seed an exam attempt with one pending written answer for teacher grading queue!
    const exId = examIdsByGrade[s.grade];
    const qIds = questionIdsByGrade[s.grade];
    const maxScore = qIds.length * 10;
    const autoScore = Math.max(0, (qIds.length - 2) * 10);
    const pct = Math.round((autoScore / maxScore) * 100);
    const attIns = await db.query<{ id: string }>(
      `INSERT INTO exam_attempts (exam_id, student_id, started_at, submitted_at, status, auto_score, total_score, max_score, percentage, time_spent_seconds)
       VALUES ($1,$2,NOW() - INTERVAL '20 minutes', NOW(), 'submitted', $3, $3, $4, $5, 1100) RETURNING id`,
      [exId, s.userId, autoScore, maxScore, pct]
    );
    const attId = attIns.rows[0].id;

    for (let i = 0; i < qIds.length; i++) {
      const qid = qIds[i];
      const isManual = qid === manualQuestionIds[s.grade];
      const isCorrect = isManual ? null : i !== 1; // make 2nd question wrong to show weak-topic detection!
      await db.query(
        `INSERT INTO student_answers (attempt_id, question_id, answer_text, is_correct, points_awarded, max_points, needs_manual_grading)
         VALUES ($1,$2,$3,$4,$5,10,$6)`,
        [
          attId,
          qid,
          isManual ? 'By applying the mathematical rule step by step, we compare both sides and verify.' : isCorrect ? 'Verified' : '0',
          isCorrect,
          isCorrect ? 10 : 0,
          isManual,
        ]
      );
    }

    // Seed 1 class assignment per grade
    if (ctx.classes[s.grade] && gradeSlugs[0]) {
      await db.query(
        `INSERT INTO assignments (class_id, teacher_id, title_en, title_km, description_en, description_km, lesson_id, exam_id, max_score)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,100)`,
        [
          ctx.classes[s.grade],
          ctx.users.teacher1,
          `Week 1 Mastery Practice (Grade ${s.grade})`,
          `លំហាត់ប្រចាំសប្តាហ៍ទី១ (ថ្នាក់ទី${s.grade})`,
          `Complete the assigned lesson and end-of-lesson quiz.`,
          `សូមអានមេរៀន និងធ្វើតេស្តចុងមេរៀន។`,
          lessonsBySlug[gradeSlugs[0]],
          exId,
        ]
      );
    }
  }
}
