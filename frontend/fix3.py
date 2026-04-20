import os, glob

def main():
    src_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src')
    files = glob.glob(os.path.join(src_dir, '**', '*.jsx'), recursive=True) + glob.glob(os.path.join(src_dir, '**', '*.js'), recursive=True)
    count = 0
    for f in files:
        try:
            with open(f, 'rb') as fp:
                data = fp.read()
            original_text = data.decode('utf-8', errors='replace')
            
            # Normalize line endings: strip out \r completely, Windows text mode will add it back cleanly
            new_text = original_text.replace('\r\n', '\n').replace('\r', '')
            
            if new_text != original_text:
                # Use newline='' to prevent Windows from doing \r\n conversion if we manually handle it, 
                # but since we want standard LF or CRLF, let's just write cleanly.
                with open(f, 'w', encoding='utf-8', newline='\n') as fp:
                    fp.write(new_text)
                count += 1
        except Exception as e:
            print(f'Error on {f}: {e}')
    print(f'Done normalizing newlines in {count} files.')

if __name__ == "__main__":
    main()
