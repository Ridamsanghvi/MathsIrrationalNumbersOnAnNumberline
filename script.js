const canvas = document.getElementById('spiralCanvas');
const ctx = canvas.getContext('2d');
const input = document.getElementById('numberInput');
const btn = document.getElementById('drawBtn');

let animationId;
const spiralColors = [
    'rgba(245, 245, 245, 1)',
    'rgba(235, 235, 235, 1)',
    'rgba(225, 225, 225, 1)'
];

function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}

window.addEventListener('resize', () => {
    resizeCanvas();
    // Re-draw could go here if state was fully saved, but simple clear is fine for now
});

resizeCanvas();

function drawDashedArc(ctx, center, radius, startAngle, endAngle) {
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    // Canvas arc: arc(x, y, radius, startAngle, endAngle, counterclockwise)
    // Our startAngle is negative. endAngle is 0. 
    // We want to draw from negative to 0 clockwise.
    ctx.arc(center.x, center.y, radius, startAngle, endAngle, false);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]); // Reset
}

function getSpiralPoints(N, scale) {
    const points = [{x: 0, y: 0}];
    const angles = [0];
    let theta = 0;
    
    for (let i = 1; i <= N; i++) {
        let r;
        if (i === 1) {
            r = 1;
        } else {
            // Angle decreases to spiral counter-clockwise correctly on a Canvas screen (Y is down)
            theta -= Math.atan(1 / Math.sqrt(i - 1));
            r = Math.sqrt(i);
        }
        
        const x = r * Math.cos(theta) * scale;
        const y = r * Math.sin(theta) * scale;
        points.push({x, y});
        angles.push(theta);
    }
    return { points, angles };
}

function startDrawing() {
    const val = parseInt(input.value);
    if (isNaN(val) || val < 2) return;
    
    if (animationId) cancelAnimationFrame(animationId);
    
    const targetN = val;
    const maxRadius = Math.sqrt(targetN);
    
    // Calculate dynamic scale to ensure it fits perfectly inside the canvas
    const cx = canvas.width / 2;
    // Offset slightly downwards so the arc and number line have space
    const cy = canvas.height / 2 + (canvas.height > 600 ? 100 : 40);
    const origin = { x: cx, y: cy };
    
    // Fit into available space
    const availableSpace = Math.min(cx - 40, cy - 80);
    // Ensure a nice maximum scale so small N isn't ridiculously huge
    const scale = Math.min(80, availableSpace / maxRadius);
    
    const { points, angles } = getSpiralPoints(targetN, scale);
    
    let currentTriangle = 1;
    let framesCounter = 0;
    const framesPerTriangle = 10; // Animation speed

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // 1. Draw Number Line
        ctx.beginPath();
        ctx.moveTo(0, origin.y);
        ctx.lineTo(canvas.width, origin.y);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw integer ticks
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.font = '12px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let i = 0; i <= Math.ceil(maxRadius) + 1; i++) {
            const tickX = origin.x + i * scale;
            if (tickX < canvas.width) {
                ctx.beginPath();
                ctx.moveTo(tickX, origin.y - 5);
                ctx.lineTo(tickX, origin.y + 5);
                ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
                ctx.stroke();
                ctx.fillText(i.toString(), tickX, origin.y + 10);
            }
        }
        
        // 2. Draw Triangles up to currentTriangle
        for (let i = 1; i <= currentTriangle; i++) {
            const p0 = origin;
            const p1 = { x: origin.x + points[i].x, y: origin.y + points[i].y };
            const p2 = { x: origin.x + points[i+1].x, y: origin.y + points[i+1].y };
            
            // Fill Triangle
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.closePath();
            ctx.fillStyle = spiralColors[(i - 1) % spiralColors.length];
            ctx.fill();
            
            // Stroke Triangle edges
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.stroke();
            
            // Label Hypotenuse
            ctx.fillStyle = '#000000';
            ctx.font = '14px Inter';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const midX = (p0.x + p2.x) / 2;
            const midY = (p0.y + p2.y) / 2;
            ctx.fillText(`√${i+1}`, midX, midY);
            
            // Label Outer Leg (Length 1)
            const legMidX = (p1.x + p2.x) / 2;
            const legMidY = (p1.y + p2.y) / 2;
            const dx = legMidX - p0.x;
            const dy = legMidY - p0.y;
            const dist = Math.hypot(dx, dy);
            const offset = 12;
            const ox = (dx / dist) * offset;
            const oy = (dy / dist) * offset;
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.font = '12px Inter';
            ctx.fillText('1', legMidX + ox, legMidY + oy);
            
            // 3. Final Arc Logic - ONLY drop arc for the final requested number
            if (i === targetN - 1 && currentTriangle === targetN - 1) {
                const radius = Math.sqrt(i + 1) * scale;
                const theta = angles[i + 1];
                
                drawDashedArc(ctx, origin, radius, theta, 0);
                
                // Draw dot on number line
                const hitX = origin.x + radius;
                ctx.beginPath();
                ctx.arc(hitX, origin.y, 4, 0, Math.PI * 2);
                ctx.fillStyle = '#000000';
                ctx.fill();
                
                // Bold Label for the final root on number line
                ctx.fillStyle = '#000000';
                ctx.font = 'bold 16px Inter';
                ctx.textBaseline = 'bottom';
                ctx.fillText(`√${i+1}`, hitX, origin.y - 10);
            }
        }
        
        // 4. Animation Frame Increment
        if (currentTriangle < targetN - 1) {
            framesCounter++;
            if (framesCounter >= framesPerTriangle) {
                framesCounter = 0;
                currentTriangle++;
            }
            animationId = requestAnimationFrame(animate);
        }
    }
    
    animate();
}

// Event Listeners
btn.addEventListener('click', startDrawing);
input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') startDrawing();
});

// Initial instruction text on canvas
ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
ctx.font = '16px Inter';
ctx.textAlign = 'center';
ctx.fillText('Enter a number above to start generating the spiral.', canvas.width / 2, canvas.height / 2);
