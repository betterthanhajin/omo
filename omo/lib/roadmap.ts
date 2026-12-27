type Track = "Frontend" | "Backend";

export type RoadmapSkill = {
  id: string;
  name: string;
  track: Track;
  category: Track | "Web";
  level: number;
  years: number;
  description: string;
};

const javascriptDescription =
  "Programming language that adds interactivity to web pages";

export const roadmapSkills: RoadmapSkill[] = [
  {
    id: "internet",
    name: "Internet",
    track: "Frontend",
    category: "Web",
    level: 5,
    years: 3,
    description: "Knowledge of basic web infrastructure and how the web works",
  },
  {
    id: "html",
    name: "HTML",
    track: "Frontend",
    category: "Web",
    level: 5,
    years: 2.5,
    description: "Markup language for defining the structure of web pages",
  },
  {
    id: "css",
    name: "CSS",
    track: "Frontend",
    category: "Web",
    level: 4,
    years: 2,
    description: "Style sheet language for visual presentation of web pages",
  },
  {
    id: "js-frontend",
    name: "JavaScript",
    track: "Frontend",
    category: "Frontend",
    level: 4,
    years: 1.5,
    description: javascriptDescription,
  },
  {
    id: "java",
    name: "Java",
    track: "Backend",
    category: "Backend",
    level: 4,
    years: 2,
    description:
      "Object-oriented programming language used for backend development",
  },
  {
    id: "js-backend",
    name: "JavaScript",
    track: "Backend",
    category: "Backend",
    level: 4,
    years: 1.5,
    description: javascriptDescription,
  },
  {
    id: "vue",
    name: "Vue.js",
    track: "Frontend",
    category: "Frontend",
    level: 3,
    years: 1,
    description:
      "Progressive JavaScript framework for building user interfaces",
  },
  {
    id: "spring-boot",
    name: "Spring Boot",
    track: "Backend",
    category: "Backend",
    level: 4,
    years: 1.5,
    description: "Java-based framework for building web applications",
  },
  {
    id: "spring-mvc",
    name: "Spring MVC",
    track: "Backend",
    category: "Backend",
    level: 3,
    years: 1,
    description: "Spring module implementing the MVC architectural pattern",
  },
];

export const additionalSkillAreas = [
  { label: "Database", skills: ["MySQL", "MongoDB", "PostgreSQL"] },
  { label: "DevOps", skills: ["Git", "Docker", "AWS", "CI/CD"] },
  {
    label: "Additional Technologies",
    skills: ["TypeScript", "React", "Node.js", "GraphQL"],
  },
];
