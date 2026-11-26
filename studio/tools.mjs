import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {crew} from './crew.mjs';
import {themes} from './themes.mjs';

const track=z.enum(['video','vo','music','sfx']);
const time=z.number().finite().min(0).max(7200);
const revision=z.number().int().nonnegative().optional();
const id=z.string().min(1).max(160);
const craft=z.enum(['filmcraft','effectcraft','figcraft']);

export const tools={
  get_agent_references:['Read the references assigned to this local agent. Supply a project ID to include its series assets.',{agent:z.enum(crew.map(a=>a.name)),projectId:id.optional()}],
  set_agent_reference:['Assign, update or remove a library reference for one agent.',{agent:z.enum(crew.map(a=>a.name)),assetId:id,assigned:z.boolean(),note:z.string().max(360).optional(),revision}],
  create_theme_scene:['Build an editable cue from isolated VFX and audio. Local planners can use an optional project library and explicitly opt in to private assets. Codex uses only public Global metadata.',{themeId:z.enum(themes.map(t=>t.id)),planner:z.enum(['library','codex','agent']).default('library'),projectId:id.optional(),includePrivate:z.boolean().optional(),
    picks:z.object({vfx:id.nullable(),vo:id.nullable(),music:id.nullable(),sfx:id.nullable(),ambience:id.nullable().optional()}).strict().optional()}],
  craft_roster:['List the seven Studio agent callsigns, their editing roles, suggested workspaces, and cursor colors.',{}],
  craft_sessions:['List live combined-editor sessions. Use an id when more than one browser is open.',{}],
  craft_command:['Work directly in a live FilmCraft, EffectCraft or FigCraft editor. Multiple agents can target the same session and editor. Use focus to show where you are looking, commands to discover native commands (filter with command), inspect to read current state and revision, or execute with explicit object ids to edit and checkpoint. Supply expectedRevision when an edit depends on a previous read. An optional normalized pointer visualizes focus without clicking.',{
    session:z.string().uuid().optional(), agent:z.string().trim().min(1).max(48), editor:craft,
    action:z.enum(['focus','commands','inspect','execute']), command:z.string().max(180).optional(),
    params:z.record(z.unknown()).optional(), expectedRevision:z.number().int().nonnegative().optional()
      .describe('For a change based on a previous inspection, supply its editor revision. A stale change is refused before execution.'),
    label:z.string().trim().min(1).max(120),
    pointer:z.object({x:z.number().min(0).max(1),y:z.number().min(0).max(1)}).optional()}],
  list_assets:['List library assets, media previews, and available native Craft sources.',{group:z.enum(['edit','vo','music','sfx','vfx']).optional()}],
  list_library_projects:['List the local asset libraries assigned to series and projects.',{}],
  create_library_project:['Create a local library for a project or series.',{name:z.string().trim().min(1).max(70),revision}],
  list_components:['List reusable components, optionally by scope. Project assets require their project ID.',{group:z.enum(['vfx','vo','music','sfx','ambience']).optional(),scope:z.enum(['global','project','private']).optional(),projectId:id.optional()}],
  import_media:['Import a file from the Video Tools workspace into Private or the specified local Project library.',{file:z.string().min(1).max(1000),group:z.enum(['edit','vo','music','sfx','vfx','ambience']).optional(),projectId:id.optional()}],
  get_project:['Read the library rough-cut timeline and clip timings (/library). For the open native editor use craft_command.',{}],
  rename_project:['Rename the current project.',{name:z.string().trim().min(1).max(90),revision}],
  set_asset_choice:['Record whether a library asset is kept, excluded, or pending. Source files stay available.',{
    assetId:id,choice:z.enum(['keep','exclude','pending']),revision}],
  add_clip:['Add a library asset to a rough-cut track on /library. Positions and durations are seconds at 30 fps. Live FilmCraft scenes use craft_command.',{
    assetId:id,track:track.optional(),start:time.optional(),sourceIn:time.optional(),duration:time.optional(),
    gain:z.number().min(0).max(2).optional(),revision}],
  update_clip:['Move, trim, set a look, or remix an existing clip.',{
    id,revision,start:time.optional(),sourceIn:time.optional(),duration:time.optional(),
    gain:z.number().min(0).max(2).optional(),muted:z.boolean().optional(),sourceAudio:z.boolean().optional(),
    look:z.enum(['clean','amber','ink','punch']).optional()}],
  split_clip:['Split a clip at a timeline timestamp.',{id,at:time,revision}],
  remove_clip:['Remove a clip instance from the timeline.',{id,revision}],
  analyze_audio:['Start local audio analysis for waveform, loudness, BPM, beats, onsets, and cut suggestions.',{
    assetId:id,bpm:z.number().min(20).max(400).optional(),cutEvery:z.number().int().min(1).max(32).optional()}],
  get_job:['Read progress, results, and a download URL for a running or finished job.',{id}],
  render_project:['Render the current timeline to a 1080p30 MP4.',{}],
  export_filmcraft:['Export the shared timeline as an editable FilmCraft project. Applied browser looks are rendered when needed.',{}],
  inspect_craft:['Inspect the native FilmCraft timeline, EffectCraft project, or FigCraft document for an asset.',{assetId:id,engine:craft}],
  render_craft_preview:['Render a native Craft frame. Supply frameName for a named FigCraft frame.',{
    assetId:id,engine:craft,seconds:time.optional(),frameName:z.string().max(160).optional()}],
};

export function validate(name, input) {
  if(!Object.hasOwn(tools,name)) throw Object.assign(new Error('Operasi tidak ditemukan.'),{status:404});
  return z.object(tools[name][1]).strict().parse(input??{});
}

export function makeMcp(execute) {
  const server=new McpServer({name:'video-tools-studio',version:'0.2.0'},{
    instructions:'Pick a callsign with craft_roster and read get_agent_references for its media examples and notes before editing. Use craft_sessions and craft_command for live editing. Agents can share one session and editor. Use explicit target ids and expectedRevision for dependent changes. create_theme_scene builds a separate native draft using library assets. The rough-cut timeline tools operate on /library.',
  });
  for(const [name,[description,inputSchema]] of Object.entries(tools)){
    server.registerTool(name,{description,inputSchema,annotations:{
      readOnlyHint:['get_agent_references','list_components','list_library_projects','craft_roster','craft_sessions','list_assets','get_project','get_job','inspect_craft'].includes(name),
      destructiveHint:name==='remove_clip',
    }},async parameters=>{
      try {
        const result=await execute(name,parameters);
        return {content:[{type:'text',text:JSON.stringify(result)}],structuredContent:{result}};
      } catch(error) {
        return {isError:true,content:[{type:'text',text:error.message}]};
      }
    });
  }
  return server;
}
