import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const track=z.enum(['video','vo','music','sfx']);
const time=z.number().finite().min(0).max(7200);
const revision=z.number().int().nonnegative().optional();
const id=z.string().min(1).max(160);
const craft=z.enum(['filmcraft','effectcraft','figcraft']);

export const tools={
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
  import_media:['Import an audio or video file located inside the Video Tools workspace.',{file:z.string().min(1).max(1000)}],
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
    instructions:'For collaborative editing, use craft_roster, craft_sessions and craft_command. Pick a callsign with a suitable role. Agents can share one live browser session and one editor. Use distinct agent names, explicit target ids and an expectedRevision for dependent changes. The other timeline tools operate on the library rough cut.',
  });
  for(const [name,[description,inputSchema]] of Object.entries(tools)){
    server.registerTool(name,{description,inputSchema,annotations:{
      readOnlyHint:['craft_roster','craft_sessions','list_assets','get_project','get_job','inspect_craft'].includes(name),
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
