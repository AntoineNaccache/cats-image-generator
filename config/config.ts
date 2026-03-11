
const CUTE_CAT_NAMES = [
  'Biscuit', 'Luna', 'Mochi', 'Figaro', 'Cleo', 'Sable', 'Cosimo', 'Pippin',
  'Toffee', 'Isolde', 'Marzipan', 'Donatello', 'Nougat', 'Caspian', 'Fable',
  'Tulip', 'Rembrandt', 'Caramel', 'Zelda', 'Pebble',
];

const CAT_BREEDS = [
  'Siamese', 'Persian', 'Maine Coon', 'Bengal', 'Ragdoll',
  'British Shorthair', 'Scottish Fold', 'Sphynx', 'Norwegian Forest Cat',
  'Abyssinian', 'Birman', 'Burmese', 'Devon Rex', 'Russian Blue', 'Turkish Angora',
];

export interface RenaissancePainting {
  title: string;
  artist: string;
  date: string;
  imageUrl?: string;
}

// ---------------------------------------------------------------------------
// Fruit cat agent
// ---------------------------------------------------------------------------
export class FruitCatAgentConfig {
  readonly model = 'mistral-medium-2505';
  readonly agent_name = 'fruitcat';
  readonly description = 'An agent that generates fruit themed cat pictures';
  readonly tools = [{ type: 'image_generation' as const }];
  readonly userMessage = 'Generate the image according to your instructions.';

  readonly fruitlist = ['orange', 'watermelon', 'pineapple', 'apple', 'cherry', 'strawberry'];
  #chosen_fruit?: string;

  get chosen_fruit() {
    return this.#chosen_fruit;
  }

  private randomElement<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  generateSystemPrompt(cat?: { name: string; age: number; breed: string }): string {
    const fruit = this.randomElement(this.fruitlist);
    this.#chosen_fruit = fruit;
    if (cat) {
      return `Your role is to generate cute fruit themed cat images. Generate an image of a ${cat.breed} cat named ${cat.name} (${cat.age} years old) dressed as ${fruit}`;
    }
    return `Your role is to generate cute fruit themed cat images. Generate an image of a cat dressed as ${fruit}`;
  }
}

// ---------------------------------------------------------------------------
// Renaissance cat agent
// ---------------------------------------------------------------------------
export class RenaissanceCatAgentConfig {
  readonly model = 'pixtral-large-latest';
  readonly agent_name = 'renaissance-portraitist';
  readonly description = 'An agent that generates Renaissance oil painting portraits of cats';
  readonly tools = [{ type: 'image_generation' as const }];

  private randomElement<T>(array: T[]): T {
    return array[Math.floor(Math.random() * array.length)];
  }

  randomBreed(): string {
    return this.randomElement(CAT_BREEDS);
  }

  randomAge(): number {
    return Math.floor(Math.random() * 15) + 1;
  }

  generateAutoName(artist?: string | null): string {
    const cuteName = this.randomElement(CUTE_CAT_NAMES);
    const lastName = artist ? artist.split(' ').pop() : null;
    return lastName ? `${cuteName} de ${lastName}` : cuteName;
  }

  generateSystemPrompt(painting: RenaissancePainting, breed: string): string {
    return `You are a Renaissance master painter. Generate a formal oil-painted portrait of a ${breed} cat as the subject of a Renaissance masterpiece, inspired by the style, composition, and atmosphere of "${painting.title}" by ${painting.artist} (${painting.date}). The cat should be posed formally as a Renaissance portrait subject with rich textures, dramatic chiaroscuro lighting, warm earthy tones, and period-appropriate background details such as drapery, columns, or a distant landscape. The result should look like a genuine Renaissance painting where the subject happens to be a cat.`;
  }

  generateUserInput(painting: RenaissancePainting): any {
    if (painting.imageUrl) {
      return [
        {
          role: 'user',
          content: [
            { type: 'image_url', imageUrl: { url: painting.imageUrl } },
            { type: 'text', text: 'Generate a cat portrait inspired by this painting, following your system instructions.' },
          ],
        },
      ];
    }
    return 'Generate a Renaissance cat portrait following your system instructions.';
  }
}
