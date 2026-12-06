
import { projectService } from "./project.service";
import type { Project } from "@/types/project";

export async function getProjectOptions(): Promise<Project[]> {
  const first = await projectService.getProjects({
    page: 1,
    page_size: 100,
  });

  const projects = [...first.items];

  for (
    let page = 2;
    page <= first.total_pages;
    page++
  ) {
    const response = await projectService.getProjects({
      page,
      page_size: 100,
    });

    projects.push(...response.items);
  }

  return projects;
}
