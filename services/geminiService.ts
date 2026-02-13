
import { GoogleGenAI, Type } from "@google/genai";
import { YearLevel } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateGameContent = async (year: YearLevel, level: number) => {
  const prompt = `Generate educational typing content for a Year ${year} student at Level ${level}. 
  I need:
  1. 25 educational words (age-appropriate).
  2. 20 unique boss phrases (EACH PHRASE MUST HAVE 2-3 WORDS, NO PUNCTUATION). 
     Higher years/levels should have longer and more complex words in the phrases.
  3. Two unique power-up phrases: 
     - A Cannon upgrade phrase (2 words, like "MEGA BLASTER").
     - A Health upgrade phrase (2 words, like "SHIELD REPAIR").
  
  Year 1: 3-4 letter phonics words. 
  Year 2: 4-6 letter common words. 
  Year 3: 6-8 letter educational words. 
  Year 4: 8+ letter challenging words.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            words: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "25 age-appropriate words.",
            },
            bossPhrases: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "20 phrases (2-3 words each) for the boss fight.",
            },
            cannonUpgrade: {
              type: Type.STRING,
              description: "A two-word phrase for Cannon upgrade.",
            },
            healthUpgrade: {
              type: Type.STRING,
              description: "A two-word phrase for Health upgrade.",
            }
          },
          required: ["words", "bossPhrases", "cannonUpgrade", "healthUpgrade"]
        }
      }
    });

    const data = JSON.parse(response.text.trim());
    data.bossPhrases = data.bossPhrases.map((p: string) => p.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").toUpperCase());
    return data;
  } catch (error) {
    console.error("Error generating content:", error);
    const fallbacks = {
      [YearLevel.YEAR_1]: { words: ["cat", "hat", "dog"], bossPhrases: ["BIG RED CAT", "FAST GREEN TANK", "SMALL BLUE BOX"], cannonUpgrade: "SUPER SHOT", healthUpgrade: "FIX ARMOR" },
      [YearLevel.YEAR_2]: { words: ["jump", "green", "small"], bossPhrases: ["GIANT SCARY MONSTER", "RUN FAST NOW", "JUMP OVER WALL"], cannonUpgrade: "POWER BLAST", healthUpgrade: "IRON SHIELD" },
      [YearLevel.YEAR_3]: { words: ["adventure", "explore"], bossPhrases: ["ANCIENT GOLDEN DRAGON", "MYSTERY CAVE JOURNEY", "SCIENCE LAB EXPLORE"], cannonUpgrade: "FIRE STORM", healthUpgrade: "ENERGY CORE" },
      [YearLevel.YEAR_4]: { words: ["exploration", "magnificent"], bossPhrases: ["GALACTIC GUARDIAN FORCE", "ENVIRONMENTAL PROTECTION PLAN", "SYSTEM REBOOT SEQUENCE"], cannonUpgrade: "LASER BEAM", healthUpgrade: "NANO REPAIR" },
    };
    return fallbacks[year];
  }
};
