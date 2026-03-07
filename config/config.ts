

export class AgentConfig{

    fruitlist: string[]=["orange","watermelon","pineapple","apple","cherry","strawberry"];// You can add other fruits
    description: string= "An agent that generates fruit themed cat pictures";
    model: string ="mistral-medium-2505";
    agent_name:string="fruitcat"
    #chosen_fruit?:string=""
    readonly tools = [
  {
    "type": "image_generation" as const
  }
];
    // Getter
    get chosen_fruit() {
      return this.#chosen_fruit;
    }

    private randomElement<T>(array: T[]):T {
        return array[Math.floor(Math.random() * array.length)];    
    }
    
    public generate_agent_system_prompt(cat?: { name: string; age: number; breed: string }){
        const fruit = this.randomElement(this.fruitlist);
        this.#chosen_fruit=fruit
        if (cat) {
          return `Your role is to generate cute fruit themed cat images. Generate an image of a ${cat.breed} cat named ${cat.name} (${cat.age} years old) dressed as ${fruit}`;
        }
        return `Your role is to generate cute fruit themed cat images. Generate an image of a cat dressed as ${fruit}`;

    }
    
    }


