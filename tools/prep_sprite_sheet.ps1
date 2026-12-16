$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PSScriptRoot '..\assets\green_city_sprite_sheet.png'
$characterSheetPath = Join-Path $PSScriptRoot '..\assets\female_character_sprite_sheet.png'
$outputPath = Join-Path $PSScriptRoot '..\assets\sprites.json'
$sourcePath = [System.IO.Path]::GetFullPath($sourcePath)
$characterSheetPath = [System.IO.Path]::GetFullPath($characterSheetPath)
$outputPath = [System.IO.Path]::GetFullPath($outputPath)

if (-not (Test-Path -LiteralPath $sourcePath)) {
    throw "Sprite sheet not found: $sourcePath"
}
if (-not (Test-Path -LiteralPath $characterSheetPath)) {
    throw "Character sprite sheet not found: $characterSheetPath"
}

Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class SpriteSheetProcessor
{
    private static void AddNeighbor(
        int index, int sourceIndex, int width, int stride, int tolerance,
        byte[] pixels, bool[] visited, Queue<int> queue)
    {
        if (index < 0 || visited[index]) return;
        int x = index % width;
        int y = index / width;
        int offset = y * stride + x * 4;
        int sourceY = sourceIndex / width;
        int sourceOffset = sourceY * stride + (sourceIndex % width) * 4;
        if (Math.Abs(pixels[sourceOffset] - pixels[offset]) <= tolerance &&
            Math.Abs(pixels[sourceOffset + 1] - pixels[offset + 1]) <= tolerance &&
            Math.Abs(pixels[sourceOffset + 2] - pixels[offset + 2]) <= tolerance)
        {
            visited[index] = true;
            queue.Enqueue(index);
        }
    }

    public static Bitmap RemoveBackground(Bitmap input, int tolerance)
    {
        Bitmap output = new Bitmap(input.Width, input.Height, PixelFormat.Format32bppArgb);
        using (Graphics graphics = Graphics.FromImage(output))
        {
            graphics.DrawImage(input, 0, 0, input.Width, input.Height);
        }

        Rectangle bounds = new Rectangle(0, 0, output.Width, output.Height);
        BitmapData data = output.LockBits(bounds, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int stride = data.Stride;
        int length = Math.Abs(stride) * output.Height;
        byte[] pixels = new byte[length];
        Marshal.Copy(data.Scan0, pixels, 0, length);

        int width = output.Width;
        int height = output.Height;
        bool[] visited = new bool[width * height];
        Queue<int> queue = new Queue<int>();

        Action<int> enqueue = delegate(int index)
        {
            if (!visited[index])
            {
                visited[index] = true;
                queue.Enqueue(index);
            }
        };

        for (int x = 0; x < width; x++)
        {
            enqueue(x);
            enqueue((height - 1) * width + x);
        }
        for (int y = 1; y < height - 1; y++)
        {
            enqueue(y * width);
            enqueue(y * width + width - 1);
        }

        while (queue.Count > 0)
        {
            int index = queue.Dequeue();
            int x = index % width;
            int y = index / width;
            pixels[y * stride + x * 4 + 3] = 0;

            if (x > 0) AddNeighbor(index - 1, index, width, stride, tolerance, pixels, visited, queue);
            if (x + 1 < width) AddNeighbor(index + 1, index, width, stride, tolerance, pixels, visited, queue);
            if (y > 0) AddNeighbor(index - width, index, width, stride, tolerance, pixels, visited, queue);
            if (y + 1 < height) AddNeighbor(index + width, index, width, stride, tolerance, pixels, visited, queue);
        }

        Marshal.Copy(pixels, 0, data.Scan0, length);
        output.UnlockBits(data);
        return output;
    }

    public static string CropAsDataUrl(Bitmap source, int x, int y, int width, int height)
    {
        using (Bitmap crop = source.Clone(
            new Rectangle(x, y, width, height),
            PixelFormat.Format32bppArgb))
        using (MemoryStream stream = new MemoryStream())
        {
            crop.Save(stream, ImageFormat.Png);
            return "data:image/png;base64," + Convert.ToBase64String(stream.ToArray());
        }
    }

    public static void SaveCrop(Bitmap source, int x, int y, int width, int height, string path)
    {
        using (Bitmap crop = source.Clone(
            new Rectangle(x, y, width, height),
            PixelFormat.Format32bppArgb))
        {
            // Remove green-screen spill left along the character outline.
            for (int pixelY = 0; pixelY < crop.Height; pixelY++)
            for (int pixelX = 0; pixelX < crop.Width; pixelX++)
            {
                Color pixel = crop.GetPixel(pixelX, pixelY);
                if (pixel.A > 0 && pixel.G > pixel.R + 24 && pixel.G > pixel.B + 24)
                    crop.SetPixel(pixelX, pixelY, Color.FromArgb(0, pixel.R, pixel.G, pixel.B));
            }
            crop.Save(path, ImageFormat.Png);
        }
    }
}
'@ -ReferencedAssemblies ([System.Drawing.Bitmap].Assembly.Location)

$sheet = [System.Drawing.Bitmap]::new($sourcePath)
if ($sheet.Width -ne 1152 -or $sheet.Height -ne 768) {
    $sheet.Dispose()
    throw "Expected a 1152x768 sprite sheet; got $($sheet.Width)x$($sheet.Height)"
}
$transparentSheet = [SpriteSheetProcessor]::RemoveBackground($sheet, 8)
$sheet.Dispose()

try {
    $characterSheet = [System.Drawing.Bitmap]::new($characterSheetPath)
    if ($characterSheet.Width -ne 1536 -or $characterSheet.Height -ne 1024) {
        $size = "$($characterSheet.Width)x$($characterSheet.Height)"
        $characterSheet.Dispose()
        throw "Expected a 1536x1024 character sprite sheet; got $size"
    }
    $transparentCharacterSheet = [SpriteSheetProcessor]::RemoveBackground($characterSheet, 32)
    $characterSheet.Dispose()
    try {
        $girlIdle = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\sprites\f_right_idle.png'))
        $girlWalk0 = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\sprites\f_right_walk0.png'))
        $girlWalk1 = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\sprites\f_right_walk1.png'))
        $girlRun0 = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\sprites\f_right_run0.png'))
        $girlRun1 = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\assets\sprites\f_right_run1.png'))
        [SpriteSheetProcessor]::SaveCrop($transparentCharacterSheet, 393, 580, 136, 190, $girlIdle)
        [SpriteSheetProcessor]::SaveCrop($transparentCharacterSheet, 389, 770, 86, 127, $girlWalk0)
        [SpriteSheetProcessor]::SaveCrop($transparentCharacterSheet, 478, 770, 86, 127, $girlWalk1)
        [SpriteSheetProcessor]::SaveCrop($transparentCharacterSheet, 394, 896, 80, 100, $girlRun0)
        [SpriteSheetProcessor]::SaveCrop($transparentCharacterSheet, 484, 896, 80, 100, $girlRun1)
    }
    finally {
        $transparentCharacterSheet.Dispose()
    }

    $sprites = [ordered]@{
        bot = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 12, 389, 134, 200)
        logo = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 620, 415, 330, 185)
        trees = @(
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 20, 267, 62, 66),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 107, 263, 65, 69),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 190, 235, 69, 96),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 275, 211, 76, 118),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 361, 207, 93, 122),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 491, 188, 135, 148)
        )
        litter = @(
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 20, 44, 54, 77),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 92, 48, 61, 70),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 157, 48, 66, 75),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 224, 44, 74, 73),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 306, 42, 75, 74),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 13, 121, 76, 67),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 89, 116, 68, 72),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 167, 114, 55, 75),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 232, 115, 59, 74),
            [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 308, 117, 56, 74)
        )
        bins = [ordered]@{
            general = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 397, 42, 88, 142)
            recycle = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 486, 42, 91, 142)
            organic = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 580, 42, 94, 142)
            hazardous = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 672, 42, 90, 142)
        }
        solar = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 789, 25, 171, 162)
        solarHouse = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 958, 25, 188, 162)
        icons = [ordered]@{
            profile = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 646, 222, 77, 85)
            bag = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 743, 221, 88, 87)
            journal = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 853, 220, 82, 88)
            dashboard = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 955, 220, 83, 87)
            clock = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 1054, 220, 82, 88)
            leaf = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 632, 343, 78, 76)
            map = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 712, 342, 100, 77)
            settings = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 814, 341, 88, 78)
            recycle = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 14, 624, 82, 98)
            plant = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 176, 624, 75, 98)
            water = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 330, 624, 77, 98)
            solar = [SpriteSheetProcessor]::CropAsDataUrl($transparentSheet, 251, 624, 75, 98)
        }
    }

    $directions = @('left', 'front', 'right', 'back')
    $sprites.emo = [ordered]@{}
    foreach ($gender in @('m', 'f')) {
        $sprites[$gender] = [ordered]@{}
        foreach ($directionIndex in 0..3) {
            $direction = $directions[$directionIndex]
            $prefix = "${gender}_${direction}_"
            $sprites[$gender][$directionIndex.ToString()] = [ordered]@{
                idle = 'data:image/png;base64,' + [Convert]::ToBase64String(
                    [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "..\assets\sprites\${prefix}idle.png"))
                )
                walk = @(
                    'data:image/png;base64,' + [Convert]::ToBase64String(
                        [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "..\assets\sprites\${prefix}walk0.png"))
                    )
                    'data:image/png;base64,' + [Convert]::ToBase64String(
                        [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "..\assets\sprites\${prefix}walk1.png"))
                    )
                )
                run = @(
                    'data:image/png;base64,' + [Convert]::ToBase64String(
                        [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "..\assets\sprites\${prefix}run0.png"))
                    )
                    'data:image/png;base64,' + [Convert]::ToBase64String(
                        [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "..\assets\sprites\${prefix}run1.png"))
                    )
                )
            }
        }

        $sprites.emo[$gender] = @(
            foreach ($emotionIndex in 0..4) {
                $path = Join-Path $PSScriptRoot "..\assets\sprites\${gender}_emotion${emotionIndex}.png"
                'data:image/png;base64,' + [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($path))
            }
        )
    }

    $json = ConvertTo-Json -InputObject $sprites -Depth 8 -Compress
    [System.IO.File]::WriteAllText($outputPath, $json, [System.Text.UTF8Encoding]::new($false))
    Write-Output "Prepared sprite art in $outputPath"
}
finally {
    $transparentSheet.Dispose()
}
