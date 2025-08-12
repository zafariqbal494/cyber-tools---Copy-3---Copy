/**
 * Curriculum utility functions for parsing and validating curriculum data
 */

// Define the interfaces for curriculum data
export interface Lesson {
  title: string;
  durationMinutes: number;
  type: string;
}

export interface Module {
  title: string;
  description: string;
  durationMinutes: number;
  lessons: Lesson[];
}

/**
 * Parse and validate curriculum data from string
 * @param curriculumString The curriculum data as a string (from the DB)
 * @returns A valid curriculum array or undefined if parsing fails
 */
export function parseCurriculum(curriculumString: string | undefined | null): Module[] | undefined {
  if (!curriculumString) {
    console.warn('No curriculum data to parse');
    return undefined;
  }
  
  try {
    // Attempt to parse the string as JSON
    const parsed = JSON.parse(curriculumString);
    
    // Check if it's an array
    if (!Array.isArray(parsed)) {
      console.warn('Parsed curriculum is not an array:', parsed);
      return undefined;
    }
    
    // Check if array is empty
    if (parsed.length === 0) {
      console.warn('Parsed curriculum is an empty array');
      return undefined;
    }
    
    // Validate the structure of each module
    const validModules = parsed.every(module => 
      typeof module === 'object' &&
      typeof module.title === 'string' && 
      typeof module.description === 'string' &&
      typeof module.durationMinutes === 'number' && 
      Array.isArray(module.lessons) &&
      module.lessons.every((lesson: any) => 
        typeof lesson === 'object' &&
        typeof lesson.title === 'string' &&
        typeof lesson.durationMinutes === 'number' &&
        typeof lesson.type === 'string'
      )
    );
    
    if (!validModules) {
      console.warn('Curriculum has invalid module structure:', parsed);
      return undefined;
    }
    
    // Return validated curriculum
    return parsed as Module[];
  } catch (e) {
    console.error('Failed to parse curriculum:', e);
    return undefined;
  }
}

/**
 * Prepare curriculum data for saving to the database
 * @param curriculumData The curriculum data to stringify
 * @returns A JSON string of the curriculum data
 */
export function stringifyCurriculum(curriculumData: Module[] | undefined): string | undefined {
  if (!curriculumData || !Array.isArray(curriculumData) || curriculumData.length === 0) {
    return undefined;
  }
  
  try {
    return JSON.stringify(curriculumData);
  } catch (e) {
    console.error('Failed to stringify curriculum data:', e);
    return undefined;
  }
}

/**
 * Create a sample curriculum dataset
 * @returns A valid curriculum array for testing
 */
export function createSampleCurriculum(): Module[] {
  return [
    {
      title: "Module 1: Introduction",
      description: "Overview of key cybersecurity concepts",
      durationMinutes: 45,
      lessons: [
        {
          title: "Lesson 1: Getting Started",
          durationMinutes: 15,
          type: "video"
        },
        {
          title: "Lesson 2: Key Concepts",
          durationMinutes: 20,
          type: "video"
        }
      ]
    },
    {
      title: "Module 2: Advanced Techniques",
      description: "Dive deeper into security practices",
      durationMinutes: 60,
      lessons: [
        {
          title: "Lesson 1: Security Tools",
          durationMinutes: 25,
          type: "video"
        },
        {
          title: "Lesson 2: Practical Examples",
          durationMinutes: 35,
          type: "video"
        }
      ]
    }
  ];
} 