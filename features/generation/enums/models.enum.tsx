import { ReactNode } from "react";
import { offeringDescription, offeringName } from "@/features/catalog/catalog";

export enum AiModelsEnum {
  VEO_3 = "veo-3",
  GEMINI_FLASH_IMAGE = "gemini-flash-image",
  KLING_O3_IMAGE = "kling-o3-image",
  KLING_V3_PRO_MOTION_CONTROL = "kling-v3-pro-motion-control",
  KLING_V3_IMAGE_TO_VIDEO = "kling-v3-image-to-video",
  KLING_V3_TEXT_TO_VIDEO = "kling-v3-text-to-video",
  ELEVEN_LABS_V3_TTS = "eleven-labs-v3-tts",
  SEEDREAM_V4_5 = "seedream-v4-5",
  SEEDANCE_2_0 = "seedance-2-0",
  SEEDANCE_2_5 = "seedance-2.5",
  GPT_IMAGE_2 = "gpt-image-2",
  GROK_IMAGINE_VIDEO_1_5 = "grok-imagine-video-1.5",
  OMNIHUMAN_V2 = "omnihuman-v2",
  SMPL_GENSU = "smpl-gensu",
  SMPL_REMIX = "smpl-remix",
  SMPL_RIPPER = "smpl-ripper",
  SMPL_ARTIST = "smpl-artist",
  /** The Artist page's "Make a video clip". */
  SMPL_ARTIST_VIDEO_CLIP = "smpl-artist-video-clip",
  SMPL_AI_INFLUENCER = "smpl-ai-influencer",
  SMPL_ADS_STUDIO = "smpl-ads-studio",
  ELEVENLABS_MUSIC_V2_5 = "elevenlabs-music-v2.5",
  /** The fal version (Artist). Was "seedance-2.5-ref-to-video". */
  FAL_SEEDANCE_2_5 = "fal-seedance-2.5",
  /** fal: Alibaba's reference-to-video (images, videos and audio). */
  FAL_HAPPY_WAN = "fal-happy-wan",
  SMPL_AD_MULTIPLIER = "smpl-ad-multiplier",
  SMPL_VOICE_CHANGER = "smpl-voice-changer",
  // ffmpeg edit tools (Edit Image / Edit Video), run on our backend.
  SMPL_IMAGE_REFRAME = "smpl-image-reframe",
  SMPL_IMAGE_UPSCALE = "smpl-image-upscale",
  SMPL_VIDEO_REFRAME = "smpl-video-reframe",
  SMPL_VIDEO_FPS_BOOST = "smpl-video-fps-boost",
  SMPL_VIDEO_UPSCALE = "smpl-video-upscale",
  KLING_4_0 = "kling-4.0",
  KLING_4_0_FLASH = "kling-4.0-flash",
}

/** The ffmpeg edit tools: listed under Edit Image / Edit Video, never in composers or templates. */
export const EDIT_TOOL_IDS: ReadonlySet<string> = new Set([
  AiModelsEnum.SMPL_IMAGE_REFRAME,
  AiModelsEnum.SMPL_IMAGE_UPSCALE,
  AiModelsEnum.SMPL_VIDEO_REFRAME,
  AiModelsEnum.SMPL_VIDEO_FPS_BOOST,
  AiModelsEnum.SMPL_VIDEO_UPSCALE,
]);

export function isEditTool(id: string | null | undefined): boolean {
  return !!id && EDIT_TOOL_IDS.has(id);
}

/** Ids models had before they were renamed (old links and media still use them). */
export const LEGACY_MODEL_IDS: Record<string, AiModelsEnum> = {
  gensu: AiModelsEnum.SMPL_GENSU,
  remix: AiModelsEnum.SMPL_REMIX,
  artist: AiModelsEnum.SMPL_ARTIST,
  "ads-multiplier": AiModelsEnum.SMPL_AD_MULTIPLIER,
  "elevenlabs-voice-changer": AiModelsEnum.SMPL_VOICE_CHANGER,
  "seedance-2.5-ref-to-video": AiModelsEnum.FAL_SEEDANCE_2_5,
  // Named after Higgsfield, which no longer runs them.
  "higgsfield-ai-influencer": AiModelsEnum.SMPL_AI_INFLUENCER,
  "higgsfield-ads-studio": AiModelsEnum.SMPL_ADS_STUDIO,
};

/** The current id for a model id that may be an old one. */
export function normalizeModelId(id: string): string;
export function normalizeModelId(id: string | null | undefined): string | null | undefined;
export function normalizeModelId(id: string | null | undefined) {
  return id && id in LEGACY_MODEL_IDS ? LEGACY_MODEL_IDS[id] : id;
}
/**
 * A model, Smpl generator or Smpl tool as the UI draws it. `name` and `description` here
 * are the bundled defaults; the catalog (admin-editable) overrides them: read names with
 * getModel / withCatalog, or offeringName.
 */
export interface Model {
  id: AiModelsEnum;
  description: string;
  name: string;
  svg: ReactNode;
}
export const IMAGE_MODELS: Model[] = [
  {
    id: AiModelsEnum.GEMINI_FLASH_IMAGE,
    name: "Nano Banana 3",
    description:
      "Studio quality control, legible text, incredible consistency.",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
      >
        <path
          fill="#fff"
          d="m21.882 10.458-.103-.428h-9.485v3.939h5.667c-.588 2.74-3.318 4.184-5.549 4.184-1.623 0-3.333-.67-4.465-1.746a6.3 6.3 0 01-1.4-2.022 6.2 6.2 0 01-.502-2.393c0-1.659.76-3.318 1.865-4.41 1.106-1.091 2.776-1.702 4.437-1.702 1.902 0 3.264.99 3.774 1.443l2.853-2.784c-.837-.722-3.136-2.54-6.72-2.54C9.49 2 6.84 3.04 4.903 4.934 2.99 6.799 2 9.496 2 12s.937 5.066 2.79 6.946c1.98 2.005 4.784 3.053 7.671 3.053 2.627 0 5.117-1.01 6.892-2.841 1.745-1.804 2.647-4.3 2.647-6.916 0-1.101-.113-1.755-.118-1.784"
        />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.KLING_O3_IMAGE,
    name: "Kling O3 Image",
    description:
      "Precise editing, strong reference control, visual consistency.",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SEEDREAM_V4_5,
    name: "Seedream V4.5",
    description: "High-quality image generation with reference image support.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M12 3a9 9 0 1 0 0 18A9 9 0 0 0 12 3Zm0 0v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.GPT_IMAGE_2,
    name: "GPT Image 2",
    description:
      "Faithful prompt following with up to 16 reference images.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M4 16.5 8.5 12l3 3 3.5-3.5 5 5M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm5.5 4.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_IMAGE_REFRAME,
    name: "Smpl Image Reframe",
    description: "Change an image's aspect ratio: crop, blur fill or black bars.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2v14a2 2 0 0 0 2 2h14" />
        <path d="M18 22V8a2 2 0 0 0-2-2H2" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_IMAGE_UPSCALE,
    name: "Smpl Image Upscale",
    description: "Make an image 2x or 4x bigger and sharper.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 3h6v6" />
        <path d="M9 21H3v-6" />
        <path d="m21 3-7 7" />
        <path d="m3 21 7-7" />
      </svg>
    ),
  },
];
export const VIDEO_MODELS: Model[] = [
  {
    id: AiModelsEnum.KLING_4_0,
    name: "Kling 4.0",
    description: "Kling's newest model: video from a prompt and your reference images and videos, up to 30s in 1080p.",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    ),
  },
  {
    id: AiModelsEnum.KLING_4_0_FLASH,
    name: "Kling 4.0 Flash",
    description: "Faster, cheaper Kling 4.0: up to 20s in 720p, same references.",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_AD_MULTIPLIER,
    name: "Ad Multiplier",
    description: "Turn one winning ad into new versions with your characters and products.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3M4 9a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9Zm5 3.5v5l4-2.5-4-2.5Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.VEO_3,
    name: "Veo 3 Standard",
    description: "Production-ready video, physics-aware realism, audio-backed.",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
      >
        <path
          fill="#fff"
          d="m21.882 10.458-.103-.428h-9.485v3.939h5.667c-.588 2.74-3.318 4.184-5.549 4.184-1.623 0-3.333-.67-4.465-1.746a6.3 6.3 0 01-1.4-2.022 6.2 6.2 0 01-.502-2.393c0-1.659.76-3.318 1.865-4.41 1.106-1.091 2.776-1.702 4.437-1.702 1.902 0 3.264.99 3.774 1.443l2.853-2.784c-.837-.722-3.136-2.54-6.72-2.54C9.49 2 6.84 3.04 4.903 4.934 2.99 6.799 2 9.496 2 12s.937 5.066 2.79 6.946c1.98 2.005 4.784 3.053 7.671 3.053 2.627 0 5.117-1.01 6.892-2.841 1.745-1.804 2.647-4.3 2.647-6.916 0-1.101-.113-1.755-.118-1.784"
        />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.KLING_V3_PRO_MOTION_CONTROL,
    name: "Kling 3.0 Pro Motion Control",
    description: "Transfer motion from a video to any character",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    ),
  },
  {
    id: AiModelsEnum.KLING_V3_IMAGE_TO_VIDEO,
    name: "Kling V3 Image To Video",
    description: "Transfer Images to Flawless Videos",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    )
  },
  {
    id: AiModelsEnum.SEEDANCE_2_0,
    name: "Seedance 2.0",
    description: "Cinematic video generation with optional start/end image control.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M15 10l4.553-2.277A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_GENSU,
    name: "Gensu",
    description: "Swap characters, locations and styles in a video, keeping its motion.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_REMIX,
    name: "Remix",
    description: "Drop your character into any video.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M4 7h11l-3-3m8 13H9l3 3M20 7v4M4 17v-4" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_RIPPER,
    name: "Ripper",
    description: "Recreate a video you have the rights to with your character.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.GROK_IMAGINE_VIDEO_1_5,
    name: "Grok Imagine Video 1.5",
    description: "Fast, expressive video from a prompt or a single image.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M5 19 19 5M9.5 5H19v9.5M10 19H5v-5" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.OMNIHUMAN_V2,
    name: "OmniHuman v2",
    description: "Make the person in a photo sing or talk to your audio, perfectly lip-synced.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M12 3a4 4 0 0 1 4 4v1a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4Zm-2.5 5.5c.7.6 1.5.9 2.5.9s1.8-.3 2.5-.9M5 21a7 7 0 0 1 14 0M19 4c.8.8 1.3 1.9 1.3 3.1S19.8 9.4 19 10.2" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SEEDANCE_2_5,
    name: "Seedance 2.5",
    description: "Cinematic video from your reference images, videos and audio.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M15 10l4.553-2.277A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.FAL_HAPPY_WAN,
    name: "Happy Wan",
    description: "Video from your prompt and many references: images, videos and audio, up to 1080p.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M15 10l4.553-2.277A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M7.5 13.5c.8.8 1.6 1.2 2.5 1.2s1.7-.4 2.5-1.2M8 10h.01M12 10h.01" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.KLING_V3_TEXT_TO_VIDEO,
    name: "Kling V3 Text To Video",
    description: "Generate breathtaking videos from text prompts",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="1.5em"
        height="1.5em"
        fill="none"
        viewBox="0 0 32 32"
      >
        <path
          fill="white"
          d="m25.03 7.233.087.084.002-.002c1.667 1.649 1.19 4.961-1.228 8.716l4.755 4.685-.205.392a13.9 13.9 0 0 1-3.191 4.057 14 14 0 0 1-6.06 3.11l-.081.02-.117.027-.084.019-.186.04-.153.03-.115.022c-.123.024-.251.046-.376.067l-.105.016-.08.01-.336.041c-1.874.208-3.772 0-5.554-.607a12.7 12.7 0 0 1-4.748-2.903l-.078-.075C5.507 23.333 5.98 20.018 8.4 16.26l-4.754-4.685.204-.392A13.8 13.8 0 0 1 7.044 7.13a14.1 14.1 0 0 1 6.801-3.27c.114-.022.244-.045.369-.066a12.8 12.8 0 0 1 5.823.453 12.66 12.66 0 0 1 4.993 2.986m-1.608.201h-.004l.005.002c-1.616-.492-4.18.304-6.89 2.063 2.062-.566 4.056-.273 5.345.997 1.22 1.205 1.555 3.034 1.093 4.956q-.034.154-.082.311c2.212-3.296 2.92-6.38 1.52-7.757a1 1 0 0 0-.074-.07l-.011-.01-.016-.014-.046-.035q-.03-.024-.063-.047l-.034-.024a2.4 2.4 0 0 0-.742-.372m-1.108 7.41c-.286 1.676-1.226 3.37-2.652 4.773-1.422 1.403-3.145 2.33-4.85 2.614-1.594.266-2.97-.08-3.87-.966S9.69 19.03 9.96 17.45c.285-1.674 1.223-3.368 2.643-4.77q0 .002.008-.008l.005-.008c1.424-1.394 3.14-2.32 4.84-2.6 1.595-.265 2.967.08 3.872.967.899.885 1.25 2.238.98 3.814zm-14.45-6.81C6.78 8.98 5.865 10.1 5.162 11.349l-.009.002 4.126 4.054q.504-.699 1.079-1.383.201-.237.413-.481l.054-.06.196-.216c.006-.005.012-.016.012-.016l.036-.04.019-.022.1-.11q.079-.088.161-.172c0-.006.008-.014.008-.014l.089-.095.063-.064q.004-.006.004-.005.007-.006.006-.008l.012-.015.011-.013a.1.1 0 0 0 .027-.026l.015-.016c.034-.033.074-.072.11-.11q.029-.035.065-.07l.034-.034.021-.023.063-.061.123-.12.04-.042.046-.047a27 27 0 0 1 2.826-2.429l.13-.094h.001v-.001h.002l.13-.096q.22-.162.442-.316.238-.16.474-.314c2.143-1.407 4.241-2.252 5.954-2.42a11.55 11.55 0 0 0-7.983-1.42c-.074.012-.138.025-.204.038l-.04.008q-.9.184-1.768.489a12.8 12.8 0 0 0-4.186 2.447m.228 16.428q.343.256.782.391h-.006c1.626.49 4.18-.31 6.88-2.063-2.06.563-4.05.27-5.338-1-1.215-1.2-1.55-3.034-1.09-4.955q.035-.155.082-.312c-2.212 3.297-2.918 6.38-1.519 7.759a2 2 0 0 0 .209.18m19.035-3.518v.002a12.7 12.7 0 0 1-2.7 3.312 12.9 12.9 0 0 1-5.699 2.879l-.026.006-.07.016q-.12.031-.241.052a3 3 0 0 1-.162.03q-.172.032-.343.056l-.096.016-.109.014q-.13.017-.268.032a11.56 11.56 0 0 1-7.165-1.54c1.65-.16 3.658-.953 5.717-2.264l.118-.076.117-.077.16-.106h.001l.31-.207q.225-.155.441-.317.136-.095.267-.19a28 28 0 0 0 2.826-2.43l.06-.063.024-.027q.064-.06.123-.119l.062-.06s.016-.017.019-.025a.2.2 0 0 0 .033-.033l.071-.07.055-.055a1 1 0 0 0 .07-.071.1.1 0 0 1 .026-.025l.013-.015.011-.013s.008-.009.013-.01l.022-.024.022-.024.022-.02q-.035.036-.066.074l.05-.052.002-.002.105-.108s0-.008.008-.008l.14-.152.092-.102a.1.1 0 0 0 .029-.031l.052-.062.013-.015c.065-.067.125-.136.188-.204l.063-.073q.154-.175.306-.355l.123-.144.038-.046q.073-.09.145-.177.062-.074.12-.149.393-.49.76-.995zm0 0q0-.004.005-.006v.013l-.005-.005h.002z"
        ></path>
      </svg>
    )
  },
  // Edit Video tools (ffmpeg on our backend).
  {
    id: AiModelsEnum.SMPL_VIDEO_REFRAME,
    name: "Smpl Video Reframe",
    description: "Change a video's aspect ratio: crop, blur fill or black bars.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2v14a2 2 0 0 0 2 2h14" />
        <path d="M18 22V8a2 2 0 0 0-2-2H2" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_VIDEO_FPS_BOOST,
    name: "Smpl FPS Boost",
    description: "Smoother motion: raise a video to 30 or 60 fps.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="m12 14 4-4" />
        <path d="M3.34 19a10 10 0 1 1 17.32 0" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_VIDEO_UPSCALE,
    name: "Smpl Video Upscale",
    description: "Upscale a video to 1080p, 1440p or 4K.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 3h6v6" />
        <path d="M9 21H3v-6" />
        <path d="m21 3-7 7" />
        <path d="m3 21 7-7" />
      </svg>
    ),
  },
];
export const AUDIO_MODELS: Model[] = [
  {
    id: AiModelsEnum.ELEVEN_LABS_V3_TTS,
    name: "ElevenLabs V3 TTS",
    description: "Generate highly realistic and expressive speech",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="1.5em"
        height="1.5em"
      >
        <path
          fill="white"
          d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Zm0 14c2.76 0 5-2.24 5-5h2c0 3.53-2.61 6.43-6 6.92V21h-2v-3.08c-3.39-.49-6-3.39-6-6.92h2c0 2.76 2.24 5 5 5Z"
        ></path>
      </svg>
    )
  },
  {
    id: AiModelsEnum.SMPL_VOICE_CHANGER,
    name: "Voice Changer",
    description: "Swap the speaker's voice in a video, same words",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1.5em" height="1.5em" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 10v3" />
        <path d="M6 6v11" />
        <path d="M10 3v18" />
        <path d="M14 8v7" />
        <path d="M18 5v13" />
        <path d="M22 10v3" />
      </svg>
    )
  }
];

/** Models that run from their own studio page, not the /create prompt composer. */
export const STUDIO_MODELS: Model[] = [
  {
    id: AiModelsEnum.FAL_SEEDANCE_2_5,
    name: "Seedance 2.5 (reference)",
    description: "Seedance 2.5 from reference images and videos.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M15 10l4.553-2.277A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_ADS_STUDIO,
    name: "Ads Studio",
    description: "Ready-to-use ads from a brief and your product photos.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M10.34 15.84c-.69-.03-1.38-.04-2.09-.04H7.5a4.5 4.5 0 1 1 0-9h.75c.71 0 1.4-.01 2.09-.04m0 9.08c.25.97.58 1.91.99 2.81.25.56.06 1.24-.48 1.55l-.65.38a1.14 1.14 0 0 1-1.6-.49 22.6 22.6 0 0 1-1.48-3.56m3.22-.69a24 24 0 0 1 0-9.08m0 9.08c3.52.16 6.82 1.1 9.75 2.65A24 24 0 0 0 21 12c0-1.69-.18-3.33-.51-4.92a23.7 23.7 0 0 1-9.75 2.68" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.ELEVENLABS_MUSIC_V2_5,
    name: "ElevenLabs Music",
    description: "Full songs from a genre, a mood and your own lyrics.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 9l12-2" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_ARTIST,
    name: "Artist",
    description: "Your character performs your song, following a reference video.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm6-3a6 6 0 0 1-12 0m6 6v3m-3 0h6" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_ARTIST_VIDEO_CLIP,
    name: "Artist Video Clip",
    description: "A music video for your song: your character, or its lyrics.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M3 8h18M3 8v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8M3 8l2.5-4h3L6 8m5 0 2.5-4h3L14 8m5 0 2-4M10 12.5v4l3.5-2-3.5-2Z" />
      </svg>
    ),
  },
  {
    id: AiModelsEnum.SMPL_AI_INFLUENCER,
    name: "AI Influencer",
    description: "Photoreal human or animal influencer: a close-up and a full-body shot.",
    svg: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none">
        <path stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
          d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.1a7.5 7.5 0 0 1 15 0M18.5 3.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5Z" />
      </svg>
    ),
  },
];

const MODEL_BY_ID = new Map<string, Model>(
  [...IMAGE_MODELS, ...VIDEO_MODELS, ...AUDIO_MODELS, ...STUDIO_MODELS].map((m) => [m.id, m]),
);

export function isAiModel(value: string): value is AiModelsEnum {
  return (Object.values(AiModelsEnum) as string[]).includes(value);
}

/**
 * The definition for an id with its current (catalog) name and description, or null when
 * the id isn't known. Call useCatalog() in the component so it re-renders on renames.
 */
export function getModel(id: string): Model | null {
  const m = MODEL_BY_ID.get(normalizeModelId(id));
  if (!m) return null;
  return { ...m, name: offeringName(m.id, m.name), description: offeringDescription(m.id, m.description) };
}
