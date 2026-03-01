from rembg import remove
from PIL import Image

def process_image(input_path, output_path):
    print(f"Processing {input_path}...")
    try:
        input_img = Image.open(input_path)
        result = remove(input_img)
        result.save(output_path)
        print(f"Saved {output_path}")
    except Exception as e:
        print(f"Error processing {input_path}: {e}")

process_image("public/floating_code.png", "public/floating_code_tr.png")
process_image("public/floating_code_2.png", "public/floating_code_2_tr.png")
