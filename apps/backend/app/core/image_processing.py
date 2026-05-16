import io

from PIL import Image
from pillow_heif import register_heif_opener

register_heif_opener()


async def convert_heic_to_jpeg(input_bytes: bytes, quality: int = 92) -> bytes:
    img = Image.open(io.BytesIO(input_bytes))
    if img.mode != "RGB":
        img = img.convert("RGB")
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=quality)
    return out.getvalue()
