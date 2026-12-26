"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import {
  additionalSkillAreas,
  roadmapSkills,
  type RoadmapSkill,
} from "@/lib/roadmap";
import styles from "./studio/roadmap.module.css";

const arrangements = [
  { id: "default", label: "기본" },
  { id: "category", label: "분류" },
  { id: "level", label: "레벨" },
  { id: "timeline", label: "타임라인" },
] as const;

type Arrangement = (typeof arrangements)[number]["id"];

type SkillGroup = {
  label: string;
  skills: RoadmapSkill[];
  track?: RoadmapSkill["track"];
};

function groupSkills(arrangement: Arrangement): SkillGroup[] {
  switch (arrangement) {
    case "level":
      return [5, 4, 3].map((level) => ({
        label: `Level ${level}`,
        skills: roadmapSkills.filter((skill) => skill.level === level),
      }));
    case "timeline":
      return [3, 2.5, 2, 1.5, 1].map((years) => ({
        label: `${years}년`,
        skills: roadmapSkills.filter((skill) => skill.years === years),
      }));
    case "category":
      return (["Web", "Frontend", "Backend"] as const).map((label) => ({
        label,
        track: label === "Web" ? undefined : label,
        skills: roadmapSkills.filter((skill) => skill.category === label),
      }));
    default:
      return (["Frontend", "Backend"] as const).map((track) => ({
        label: track,
        track,
        skills: roadmapSkills.filter((skill) => skill.track === track),
      }));
  }
}

function skillLabel(skill: RoadmapSkill) {
  return skill.name === "JavaScript"
    ? `${skill.name} (${skill.track})`
    : skill.name;
}

export default function SkillsRoadmap() {
  const [arrangement, setArrangement] = useState<Arrangement>("default");
  const [glow, setGlow] = useState(false);
  const [selected, setSelected] = useState<RoadmapSkill | null>(null);
  const radioGroup = useId();
  const detailsTitle = useId();
  const detailsDescription = useId();
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const selectionTrigger = useRef<HTMLElement | null>(null);
  const revealSelection = useRef(false);
  const groups = groupSkills(arrangement);
  const inColumns = arrangement === "default";
  const currentIndex = arrangements.findIndex(({ id }) => id === arrangement);

  function focusDetails() {
    detailHeading.current?.focus({ preventScroll: true });
    detailHeading.current?.scrollIntoView({ block: "center" });
  }

  useEffect(() => {
    if (selected && revealSelection.current) {
      revealSelection.current = false;
      focusDetails();
    }
  }, [selected]);

  function selectSkill(
    skill: RoadmapSkill,
    trigger: HTMLElement,
    reveal: boolean
  ) {
    selectionTrigger.current = trigger;
    if (selected === skill && reveal) {
      focusDetails();
      return;
    }
    revealSelection.current = reveal;
    setSelected(skill);
  }

  function closeDetails() {
    setSelected(null);
    selectionTrigger.current?.focus();
  }

  function changeArrangement(next: Arrangement) {
    setArrangement(next);
    setSelected(null);
  }

  return (
    <div
      className={styles.roadmap}
      onKeyDown={(event) => {
        if (event.key === "Escape" && selected) {
          event.stopPropagation();
          closeDetails();
        }
      }}
    >
      <div className={styles.toolbar}>
        <div className={styles.modes} role="group" aria-label="정렬 방식">
          {arrangements.map(({ id, label }) => (
            <button
              className={styles.mode}
              type="button"
              key={id}
              aria-pressed={arrangement === id}
              onClick={() => changeArrangement(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          className={styles.effects}
          aria-label="발광 효과"
          title="발광 효과"
          aria-pressed={glow}
          type="button"
          onClick={() => setGlow((previous) => !previous)}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>발광 효과</span>
        </button>
      </div>

      <div className={styles.map} data-glow={glow}>
        <div className={styles.mapBar}>
          <p>
            {arrangement === "level"
              ? "예시 숙련도"
              : arrangement === "timeline"
                ? "예시 학습 기간"
                : "기술을 선택해 보세요."}
          </p>
          <button
            className={styles.cycle}
            type="button"
            onClick={() =>
              changeArrangement(
                arrangements[(currentIndex + 1) % arrangements.length].id
              )
            }
          >
            다음 보기 <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.groups} data-columns={inColumns}>
          {groups.map(({ label, skills, track }, index) => {
            const groupTitle = `${radioGroup}-group-${index}`;
            return (
              <div
                className={styles.group}
                data-track={track}
                role="group"
                aria-labelledby={groupTitle}
                key={label}
              >
                <h2 className={styles.groupTitle} id={groupTitle}>
                  {label}
                </h2>
                <ul className={styles.nodes}>
                  {skills.map((skill) => {
                    const active = selected === skill;
                    return (
                      <li
                        className={styles.skill}
                        data-track={track ?? skill.track}
                        key={skill.id}
                      >
                        <label>
                          <input
                            type="radio"
                            name={radioGroup}
                            aria-label={skillLabel(skill)}
                            aria-describedby={
                              active ? detailsDescription : undefined
                            }
                            checked={active}
                            onChange={(event) => {
                              const wasClicked =
                                event.nativeEvent instanceof MouseEvent &&
                                event.nativeEvent.detail > 0;
                              selectSkill(
                                skill,
                                event.currentTarget,
                                wasClicked
                              );
                            }}
                          />
                          <span className={styles.node}>
                            <span>
                              {skill.name}
                              {!track && skill.name === "JavaScript" && (
                                <small className={styles.nodeTrack}>
                                  {skill.track}
                                </small>
                              )}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {selected && (
        <section className={styles.detail} aria-labelledby={detailsTitle}>
          <h2 id={detailsTitle} ref={detailHeading} tabIndex={-1}>
            {skillLabel(selected)}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={closeDetails}
            aria-label="닫기"
          >
            <X size={18} aria-hidden="true" />
          </button>
          <p id={detailsDescription}>{selected.description}</p>
        </section>
      )}

      <section className={styles.shortcuts}>
        <h2>기술 바로가기</h2>
        <ul>
          {roadmapSkills.map((skill) => (
            <li key={skill.id}>
              <button
                type="button"
                className={styles.shortcut}
                aria-pressed={selected === skill}
                onClick={(event) =>
                  selectSkill(skill, event.currentTarget, true)
                }
              >
                {skillLabel(skill)}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.additional}>
        <h2>다른 기술 영역</h2>
        <div className={styles.areas}>
          {additionalSkillAreas.map(({ label, skills }) => (
            <section className={styles.area} key={label}>
              <h3>{label}</h3>
              <ul>
                {skills.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
