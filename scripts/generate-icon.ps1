Add-Type -AssemblyName System.Drawing

$bmp = New-Object System.Drawing.Bitmap(256, 256)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 48
$path.AddArc(0, 0, $r, $r, 180, 90)
$path.AddArc(256 - $r, 0, $r, $r, 270, 90)
$path.AddArc(256 - $r, 256 - $r, $r, $r, 0, 90)
$path.AddArc(0, 256 - $r, $r, $r, 90, 90)
$path.CloseFigure()

$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point(0, 0)),
  (New-Object System.Drawing.Point(256, 256)),
  ([System.Drawing.Color]::FromArgb(255, 99, 102, 241)),
  ([System.Drawing.Color]::FromArgb(255, 168, 85, 247))
)
$g.FillPath($bgBrush, $path)

$font = New-Object System.Drawing.Font("Segoe UI", 140, [System.Drawing.FontStyle]::Bold)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center
$g.DrawString("C", $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0, 4, 256, 256)), $sf)
$g.Dispose()

$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $ms.ToArray()
$ms.Dispose()
$bmp.Dispose()

$icoPath = Join-Path (Split-Path -Parent $PSScriptRoot) "build\icon.ico"
$fs = New-Object System.IO.FileStream($icoPath, [System.IO.FileMode]::Create)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR: reserved(2)=0, type(2)=1, count(2)=1
$bw.Write([UInt16]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]1)
# ICONDIRENTRY: width(1)=0(256), height(1)=0(256), colorCount(1)=0, reserved(1)=0, planes(2)=1, bitCount(2)=32, bytesInRes(4), imageOffset(4)=22
$bw.Write([Byte]0)
$bw.Write([Byte]0)
$bw.Write([Byte]0)
$bw.Write([Byte]0)
$bw.Write([UInt16]1)
$bw.Write([UInt16]32)
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()
Write-Host "Generated 256x256 icon.ico, bytes:" (Get-Item $icoPath).Length
