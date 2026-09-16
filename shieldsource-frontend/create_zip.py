import zipfile
import os

def create_posix_zip(source_dir, output_filename):
    with zipfile.ZipFile(output_filename, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(source_dir):
            for file in files:
                file_path = os.path.join(root, file)
                # Ensure POSIX slashes for Hostinger/Linux compatibility
                arcname = os.path.relpath(file_path, source_dir).replace('\\', '/')
                zipf.write(file_path, arcname)

create_posix_zip('dist', 'breachwyre-production-fixed.zip')
print("POSIX Zip created successfully!")
