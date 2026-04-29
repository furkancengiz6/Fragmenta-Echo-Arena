import Phaser from 'phaser';

export class GlowPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    constructor(game) {
        super({
            game: game,
            renderTarget: true,
            fragShader: `
                precision mediump float;
                uniform sampler2D uMainSampler;
                varying vec2 outTexCoord;
                uniform float uIntensity;

                void main() {
                    vec2 uv = outTexCoord;
                    
                    // Optimized RGB Shift & Bloom (Only 2 texture lookups total)
                    float amount = 0.002 * uIntensity;
                    vec4 color = texture2D(uMainSampler, uv);
                    vec4 shift = texture2D(uMainSampler, uv + vec2(amount, 0.0));
                    
                    vec3 finalColor = vec3(shift.r, color.g, color.b);
                    
                    // Simple scanline without sin()
                    float scanline = fract(uv.y * 200.0) < 0.5 ? 0.03 : 0.0;
                    finalColor -= scanline * uIntensity;

                    // Vignette (Cheap distance)
                    vec2 d = abs(uv - 0.5) * 1.5;
                    float vignette = 1.0 - dot(d, d);
                    
                    gl_FragColor = vec4(finalColor * vignette, color.a);
                }
            `
        });
        this._intensity = 1.0;
    }

    onDraw(renderTarget) {
        this.set1f('uIntensity', this._intensity);
        super.onDraw(renderTarget);
    }

    set intensity(value) {
        this._intensity = value;
    }
}
