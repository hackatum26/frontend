import type { Lecture } from '../cards.ts'

const TRUE_FALSE = ['True', 'False']

export const machineLearning: Lecture = {
  id: 'machine-learning',
  course: 'Machine Learning',
  title: 'Lecture 2: k-Nearest Neighbours',
  intro:
    'Chef Byte is a robot who wants to become the best cook in town, but it only learns from data. Train it well before the grand tasting!',
  cards: [
    // ---------- Remember ----------
    {
      id: 'ml-supervised',
      kind: 'choice',
      bloom: 'remember',
      topic: 'Learning types',
      prompt:
        'Chef Byte studies 10,000 recipes, and each one is labeled "tasty" or "not tasty" by a human judge. What kind of learning is this?',
      options: ['Supervised learning', 'Unsupervised learning', 'Reinforcement learning', 'No learning at all'],
      answer: 0,
      explanation:
        'Supervised learning: every training example comes with the correct answer (a label), and the model learns to map inputs to those labels.',
    },
    {
      id: 'ml-splits',
      kind: 'flashcard',
      bloom: 'remember',
      topic: 'Data splits',
      prompt: 'Training, validation and test set: what is each one used for?',
      explanation:
        'Training set: the model learns its parameters from it.\nValidation set: you compare models and tune hyperparameters on it.\nTest set: one final, honest check on unseen data. Touch it only once, at the very end.',
    },

    // ---------- Understand ----------
    {
      id: 'ml-overfitting',
      kind: 'truefalse',
      bloom: 'understand',
      topic: 'Generalization',
      prompt:
        'Chef Byte gets 100% right on the recipes it trained on, but only 55% on new recipes. This is a classic sign of underfitting.',
      options: TRUE_FALSE,
      answer: 1,
      explanation:
        'False. Great on training data but bad on new data is overfitting: the model memorized the training recipes instead of learning general rules. Underfitting would be bad on both.',
    },
    {
      id: 'ml-learning-rate',
      kind: 'choice',
      bloom: 'understand',
      topic: 'Training',
      prompt:
        'While training, Chef Byte’s loss jumps wildly up and down and never settles. What is the most likely cause?',
      options: [
        'The learning rate is too high',
        'The learning rate is too low',
        'There is too much training data',
        'The model trained for too few epochs',
      ],
      answer: 0,
      explanation:
        'With a too-high learning rate, gradient descent overshoots the minimum on every step and bounces around. A too-low learning rate would make the loss fall very slowly but smoothly.',
    },

    // ---------- Apply ----------
    {
      id: 'ml-precision',
      kind: 'choice',
      bloom: 'apply',
      topic: 'Metrics',
      prompt:
        'Chef Byte’s allergy scanner flags 50 dishes as "contains nuts". Only 40 of them really contain nuts. What is the scanner’s precision?',
      options: ['0.8', '0.4', '0.5', '1.25'],
      answer: 0,
      explanation:
        'Precision = true positives / all predicted positives = 40 / 50 = 0.8. Of everything the scanner flagged, 80% was right.',
    },
    {
      id: 'ml-kmeans',
      kind: 'choice',
      bloom: 'apply',
      topic: 'Clustering',
      prompt:
        'The restaurant wants to sort 5,000 guests into 4 taste groups. Nobody has labeled the guests. Which method fits?',
      options: [
        'k-means clustering with k = 4',
        'Linear regression',
        'A decision tree classifier',
        'Logistic regression',
      ],
      answer: 0,
      explanation:
        'Without labels, this is unsupervised learning. k-means groups similar guests into k clusters. The other three methods all need labeled training data.',
    },

    // ---------- Analyze ----------
    {
      id: 'ml-leakage',
      kind: 'choice',
      bloom: 'analyze',
      topic: 'Data quality',
      prompt:
        'A model predicts whether milk is spoiled and reaches 99% test accuracy. One of its input features is "was_thrown_away". What is the problem?',
      options: [
        'Data leakage: the feature gives away the answer',
        'The model is too small',
        'The learning rate is too low',
        'Nothing, 99% is simply a great result',
      ],
      answer: 0,
      explanation:
        'Milk is thrown away because it is spoiled, so the feature contains the label. In real use this information is not available before the prediction, and the model would fail.',
    },
    {
      id: 'ml-imbalance',
      kind: 'truefalse',
      bloom: 'analyze',
      topic: 'Metrics',
      prompt:
        'Only 1 in 100 dishes gets burnt. A model that always says "not burnt" reaches 99% accuracy, so it is an excellent burn detector.',
      options: TRUE_FALSE,
      answer: 1,
      explanation:
        'False. With imbalanced classes, accuracy is misleading. This model never finds a single burnt dish (recall = 0). Look at precision, recall or F1 instead.',
    },

    // ---------- Evaluate ----------
    {
      id: 'ml-recall',
      kind: 'choice',
      bloom: 'evaluate',
      topic: 'Metrics',
      prompt:
        'For the nut-allergy scanner, missing a nut dish could send a guest to hospital. A false alarm only means the dish gets checked again by hand. Which metric matters most?',
      options: ['Recall', 'Precision', 'Accuracy', 'Training loss'],
      answer: 0,
      explanation:
        'Recall = how many of the real nut dishes were found. Missed dishes (false negatives) are dangerous here, while false alarms are cheap, so maximize recall.',
    },
    {
      id: 'ml-model-choice',
      kind: 'choice',
      bloom: 'evaluate',
      topic: 'Model choice',
      prompt:
        'There are only 200 labeled recipes, and the head chef insists on understanding every decision the model makes. Which model is the best choice?',
      options: [
        'A small decision tree',
        'A huge deep neural network',
        'k-means clustering',
        'Guessing at random',
      ],
      answer: 0,
      explanation:
        'A small decision tree works with little data and is easy to explain: you can follow each branch. A huge neural network would overfit on 200 examples and is hard to interpret.',
    },

    // ---------- Create ----------
    {
      id: 'ml-features',
      kind: 'flashcard',
      bloom: 'create',
      topic: 'Feature engineering',
      prompt:
        'Design a model that predicts how many minutes a dish takes to cook. What is the target, and which features would you use?',
      explanation:
        'Target: cooking time in minutes (a regression problem). Avoid features that are only known after cooking, such as the actual finish time, because they leak the answer.',
      answerCode:
        'target: cook_minutes\nfeatures:\n  number_of_ingredients\n  number_of_steps\n  cooking_method  (one-hot: bake, fry, boil, ...)\n  total_weight_grams\n  oven_temperature\n  needs_marinating  (yes/no)',
    },
    {
      id: 'ml-pipeline',
      kind: 'flashcard',
      bloom: 'create',
      topic: 'ML workflow',
      prompt:
        'Plan the full pipeline for Chef Byte’s "tasty or not" classifier, from raw data to the kitchen. Which steps, in which order?',
      explanation:
        'Fit preprocessing such as scaling on the training data only, otherwise information from the test set leaks in. Keep the test set untouched until the very end.',
      answerCode:
        '1. Collect and clean labeled recipes\n2. Split into train / validation / test\n3. Engineer features (fit on train only)\n4. Train a simple baseline model\n5. Tune hyperparameters on validation\n6. Evaluate once on test (precision, recall, F1)\n7. Deploy, monitor for drift, retrain',
    },
  ],
}

/** The other Machine Learning lectures: listed, but without questions yet. */
function mockLecture(number: number): Lecture {
  return {
    id: `machine-learning-lecture-${number}`,
    course: 'Machine Learning',
    title: `Lecture ${number}: Decision Trees`,
    intro: `Placeholder for Machine Learning Lecture ${number}.`,
    cards: [],
  }
}

export const machineLearningLectures: Lecture[] = Array.from({ length: 5 }, (_, index) => {
  const number = index + 1
  return number === 2 ? machineLearning : mockLecture(number)
})
