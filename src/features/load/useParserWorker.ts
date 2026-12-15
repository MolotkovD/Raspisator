import { useCallback, useState } from "react";
import { RashRowRaw } from "../../ddd/Core/DataBlock";

/**
 * parse(text): Promise<RashRowRaw[]> + isParsing.
 */
export function useParserWorker() {
  const [isParsing, setIsParsing] = useState(false);

  const parse = useCallback((text: string): Promise<RashRowRaw[]> => {
    setIsParsing(true);
    return Promise.resolve().then(() => {
      try {
        return RashRowRaw.fromString(text);
      } finally {
        setIsParsing(false);
      }
    });
  }, []);

  return { parse, isParsing };
}